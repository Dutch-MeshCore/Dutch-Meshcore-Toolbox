// DMC fleet jobs: admin keys, job signing and ack checking, byte for byte as the
// firmware repo's tools/dmc_fleet.py (wire format: docs/dmc_fleet_design.md there).
// Everything runs in the browser; no key ever leaves it.

import { ed25519, x25519 } from '@noble/curves/ed25519.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { hmac } from '@noble/hashes/hmac.js'

export const FLEET_DATA_TYPE = 0xffd0
export const FLEET_VERSION = 1
export const FLEET_HDR_LEN = 19
export const FLEET_SIG_LEN = 64
export const FLEET_MAX_BLOB = 165
/** Room for target + script in one job (82 bytes). */
export const FLEET_TEXT_MAX = FLEET_MAX_BLOB - FLEET_HDR_LEN - FLEET_SIG_LEN
export const FLEET_MAX_COMMANDS = 8

const DOMAIN = new TextEncoder().encode('DMCFLEET1')
const ACK_DOMAIN = new TextEncoder().encode('DMCFACK1')

export type FleetAckMode = 'none' | 'errors' | 'all'
const ACK_MODES: Record<FleetAckMode, number> = { none: 0, errors: 1, all: 2 }
const F_ACK_DONE = 0x04
const F_STRICT = 0x08

// --- bytes ------------------------------------------------------------------

export function toHex(b: Uint8Array): string {
  return Array.from(b, x => x.toString(16).padStart(2, '0')).join('')
}

export function fromHex(s: string): Uint8Array | null {
  const t = s.trim()
  if (t.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(t)) return null
  const out = new Uint8Array(t.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(t.slice(i * 2, i * 2 + 2), 16)
  return out
}

/** Standard base64 without padding, as dmc_fleet.py prints it. */
export function toBase64NoPad(b: Uint8Array): string {
  let bin = ''
  for (const x of b) bin += String.fromCharCode(x)
  return btoa(bin).replace(/=+$/, '')
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let o = 0
  for (const p of parts) { out.set(p, o); o += p.length }
  return out
}

function u32le(v: number): Uint8Array {
  const b = new Uint8Array(4)
  new DataView(b.buffer).setUint32(0, v >>> 0, true)
  return b
}

function isAscii(s: string): boolean {
  return /^[\x00-\x7f]*$/.test(s)
}

// --- keys -------------------------------------------------------------------

/** A new random 32-byte Ed25519 seed (the content of a dmc_fleet.py `.key` file). */
export function generateSeed(): Uint8Array {
  const seed = new Uint8Array(32)
  crypto.getRandomValues(seed)
  return seed
}

/** Parse a `.key` file / pasted seed: 64 hex chars, surrounding whitespace allowed. */
export function parseSeed(text: string): Uint8Array | null {
  const b = fromHex(text.trim())
  return b && b.length === 32 ? b : null
}

/** The `.key` file content dmc_fleet.py keygen writes. */
export function seedFileContent(seed: Uint8Array): string {
  return `${toHex(seed)}\n`
}

export function publicKeyFromSeed(seed: Uint8Array): Uint8Array {
  return ed25519.getPublicKey(seed)
}

export interface FleetKeyInfo {
  pubHex: string
  pubBase64: string
  /** First 4 bytes of the public key, as `fleet key` and `fleet status` show it. */
  keyId: string
}

export function describeKey(seed: Uint8Array): FleetKeyInfo {
  const pub = publicKeyFromSeed(seed)
  return { pubHex: toHex(pub), pubBase64: toBase64NoPad(pub), keyId: toHex(pub.slice(0, 4)) }
}

// --- channel ----------------------------------------------------------------

/**
 * Channel secret as `fleet channel` takes it: `#name` (first 16 bytes of SHA-256 of
 * the name, '#' included) or 32/64 hex chars. Null when neither.
 */
export function channelSecret(spec: string): Uint8Array | null {
  const s = spec.trim()
  if (s.startsWith('#')) {
    if (s.length < 2) return null
    return sha256(new TextEncoder().encode(s)).slice(0, 16)
  }
  const b = fromHex(s)
  return b && (b.length === 16 || b.length === 32) ? b : null
}

/** 8-byte channel id the signature binds the job to. */
export function channelId(secret: Uint8Array): Uint8Array {
  let s = secret
  if (s.length === 32 && s.slice(16).every(x => x === 0)) s = s.slice(0, 16)
  return sha256(s).slice(0, 8)
}

// --- jobs -------------------------------------------------------------------

export interface FleetJobInput {
  seed: Uint8Array
  channel: Uint8Array // secret, from channelSecret()
  counter: number
  target: string
  script: string
  ack?: FleetAckMode
  done?: boolean
  strict?: boolean
  expires?: number // epoch seconds, 0 = never
  runAt?: number   // epoch seconds, 0 = now
}

export type FleetJobError =
  | 'target_empty' | 'script_empty' | 'too_long' | 'not_ascii' | 'counter' | 'too_many_commands' | 'time'

/** The first reason dmc_fleet.py (or the node) would refuse this job, or null. */
export function validateJob(target: string, script: string, counter: number, expires = 0, runAt = 0): FleetJobError | null {
  if (!isAscii(target) || !isAscii(script)) return 'not_ascii'
  if (target.length === 0) return 'target_empty'
  if (script.length === 0) return 'script_empty'
  if (target.length > 255 || target.length + script.length > FLEET_TEXT_MAX) return 'too_long'
  if (script.split(';').length > FLEET_MAX_COMMANDS) return 'too_many_commands'
  if (!Number.isInteger(counter) || counter <= 0 || counter >= 2 ** 32) return 'counter'
  for (const t of [expires, runAt]) {
    if (!Number.isInteger(t) || t < 0 || t >= 2 ** 32) return 'time'
  }
  return null
}

/** Signed job blob (header + target + script + Ed25519 signature), as build_job(). */
export function buildJob(j: FleetJobInput): Uint8Array {
  const expires = j.expires ?? 0
  const runAt = j.runAt ?? 0
  const err = validateJob(j.target, j.script, j.counter, expires, runAt)
  if (err) throw new Error(`fleet job: ${err}`)
  const enc = new TextEncoder()
  const targetB = enc.encode(j.target)
  const scriptB = enc.encode(j.script)
  const flags = ACK_MODES[j.ack ?? 'none'] | (j.done ? F_ACK_DONE : 0) | (j.strict ? F_STRICT : 0)
  const pub = publicKeyFromSeed(j.seed)
  const body = concat(
    new Uint8Array([FLEET_VERSION, flags]), pub.slice(0, 4),
    u32le(j.counter), u32le(expires), u32le(runAt),
    new Uint8Array([targetB.length]), targetB, scriptB,
  )
  const sig = ed25519.sign(concat(DOMAIN, channelId(j.channel), body), j.seed)
  return concat(body, sig)
}

/** `expires` as make_job() computes it: from run-at (or now) plus the hours; 0 hours = never. */
export function jobExpiry(nowSecs: number, runAt: number, expiresHours: number): number {
  if (!expiresHours) return 0
  return Math.trunc((runAt || nowSecs) + expiresHours * 3600)
}

// --- acks -------------------------------------------------------------------

/** Shared ack secret between an admin seed and a node public key (ack_secret()). */
export function ackSecret(seed: Uint8Array, nodePub: Uint8Array): Uint8Array {
  return x25519.getSharedSecret(ed25519.utils.toMontgomerySecret(seed), ed25519.utils.toMontgomery(nodePub))
}

export interface AckCheck {
  valid: boolean
  /** Why it is invalid, or '' */
  reason: '' | 'not_ack' | 'node_mismatch'
  counter: string
  status: string
  reply: string
}

/** Check an ack line (with or without the `name: ` prefix) like verify-ack. */
export function verifyAck(seed: Uint8Array, nodePub: Uint8Array, line: string): AckCheck {
  let l = line.trim()
  if (l.includes(': #')) l = l.slice(l.indexOf(': ') + 2)
  const parts = l.split(' ')
  const head = parts.slice(0, 4)
  const reply = parts.slice(4).join(' ')
  const none: AckCheck = { valid: false, reason: 'not_ack', counter: '', status: '', reply: '' }
  if (head.length < 4 || !head[0].startsWith('#')) return none
  const [counter, status, pk6, tag] = head
  const base = { counter, status, reply }
  if (toHex(nodePub.slice(0, 3)) !== pk6) return { ...base, valid: false, reason: 'node_mismatch' }
  const signed = `${counter} ${status} ${pk6}` + (reply ? ` ${reply}` : '')
  const mac = hmac(sha256, ackSecret(seed, nodePub), concat(ACK_DOMAIN, new TextEncoder().encode(signed))).slice(0, 4)
  return { ...base, valid: toHex(mac) === tag.toLowerCase(), reason: '' }
}

// --- counters ---------------------------------------------------------------

const COUNTER_PREFIX = 'dmc-fleet-counter-'

/** Last job number used with a key, kept per key id in this browser (like `<key>.counter`). */
export function loadLastCounter(keyId: string, storage: Storage = localStorage): number {
  const v = parseInt(storage.getItem(COUNTER_PREFIX + keyId) ?? '', 10)
  return Number.isInteger(v) && v > 0 ? v : 0
}

export function storeLastCounter(keyId: string, counter: number, storage: Storage = localStorage): void {
  storage.setItem(COUNTER_PREFIX + keyId, String(counter))
}

// --- companion --------------------------------------------------------------

/** Companion frame for CMD_SEND_CHANNEL_DATA, as send_via_companion() writes it. */
export function companionSendFrame(channelIdx: number, blob: Uint8Array): Uint8Array {
  const frame = concat(
    new Uint8Array([0x3e, channelIdx & 0xff, 0xff, FLEET_DATA_TYPE & 0xff, FLEET_DATA_TYPE >> 8]),
    blob,
  )
  return concat(new Uint8Array([0x3c, frame.length & 0xff, frame.length >> 8]), frame)
}

/**
 * Scan bytes received from a companion for the answer to a send: `sent` on an OK
 * frame, `error` (with the code) on an error frame, null while incomplete.
 */
export function parseCompanionReply(buf: Uint8Array): { ok: boolean; code?: number } | null {
  let i = 0
  while (i < buf.length) {
    const start = buf.indexOf(0x3e, i)
    if (start < 0 || buf.length < start + 3) return null
    const n = buf[start + 1] | (buf[start + 2] << 8)
    if (buf.length < start + 3 + n) return null
    const resp = buf.slice(start + 3, start + 3 + n)
    if (resp[0] === 0x00) return { ok: true }
    if (resp[0] === 0x01) return { ok: false, code: resp[1] }
    i = start + 3 + n
  }
  return null
}
