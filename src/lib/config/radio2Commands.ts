// Canonical model + command builders/parsers for the DMC repeater second preset
// (`radio2`): one LoRa chip visits a second preset in short, scheduled windows.
// Repeater only; firmware without it does not answer `radio2` with its settings
// line, which hides the panel.
//
// Replies are capped at 160 bytes, so every field is parsed on its own and a field
// cut off at the end keeps its default (it is then not sent unless changed).

export type Radio2Cross = 'none' | 'adverts' | 'channels' | 'all'
export type Radio2Dir = 'in' | 'out' | 'both'

export const RADIO2_CROSS: readonly Radio2Cross[] = ['none', 'adverts', 'channels', 'all']
export const RADIO2_DIR: readonly Radio2Dir[] = ['in', 'out', 'both']
export const RADIO2_BW_OPTIONS: readonly number[] = [7.8, 10.4, 15.6, 20.8, 31.25, 41.7, 62.5, 125, 250, 500]

export const RADIO2_LIMITS = {
  freq: { min: 150, max: 2500 },
  bw: { min: 7, max: 500 },
  sf: { min: 5, max: 12 },
  cr: { min: 5, max: 8 },
  period: { min: 10, max: 3600 },   // s
  window: { min: 500, max: 60000 }, // ms
  wait: { min: 0, max: 30000 },     // ms
  ttl: { min: 0, max: 7200 },       // s, 0 = 2 periods
} as const

export interface Radio2Settings {
  enabled: boolean
  freq: number // MHz, 0 = not set
  bw: number   // kHz
  sf: number
  cr: number
  period: number
  window: number
  wait: number
  ttl: number
  tx: boolean
  cross: Radio2Cross
  dir: Radio2Dir
}

export function defaultRadio2Settings(): Radio2Settings {
  return {
    enabled: false, freq: 0, bw: 0, sf: 0, cr: 0,
    period: 60, window: 3000, wait: 2000, ttl: 0, tx: true, cross: 'all', dir: 'both',
  }
}

export function cloneRadio2Settings(s: Radio2Settings): Radio2Settings {
  return { ...s }
}

const strip = (s: string): string => s.replace(/^>\s*/, '').trim()

/**
 * True when a bare `radio2` answers with the settings line
 * (`> off, params 869.618,62.5,8,8, period 60s, ...`).
 */
export function isRadio2SupportedReply(reply: string): boolean {
  return /^(?:on|off),\s*params\s/i.test(strip(reply))
}

/**
 * Parse the bare `radio2` reply:
 * `> on, params 869.618,62.5,8,8, period 60s, window 3000ms, wait 2000ms, ttl 120s, tx on, cross all, dir both`.
 * `ttl` is the effective value: 0 (two periods) is reported as two periods.
 */
export function parseRadio2(reply: string): Radio2Settings {
  const s = strip(reply)
  const d = defaultRadio2Settings()
  const num = (re: RegExp, fallback: number) => {
    const m = s.match(re)
    return m ? parseFloat(m[1]) : fallback
  }
  const params = s.match(/params\s+([\d.]+),([\d.]+),(\d+),(\d+)(?=,|$)/i)
  const cross = s.match(/cross\s+(none|adverts|channels|all)\b/i)?.[1]?.toLowerCase() as Radio2Cross | undefined
  const dir = s.match(/dir\s+(in|out|both)\b/i)?.[1]?.toLowerCase() as Radio2Dir | undefined
  const tx = s.match(/tx\s+(on|off)\b/i)?.[1]?.toLowerCase()
  return {
    enabled: /^on\b/i.test(s),
    freq: params ? parseFloat(params[1]) : d.freq,
    bw: params ? parseFloat(params[2]) : d.bw,
    sf: params ? parseInt(params[3], 10) : d.sf,
    cr: params ? parseInt(params[4], 10) : d.cr,
    period: num(/period\s+(\d+)s\b/i, d.period),
    window: num(/window\s+(\d+)ms\b/i, d.window),
    wait: num(/wait\s+(\d+)ms\b/i, d.wait),
    ttl: num(/ttl\s+(\d+)s\b/i, d.ttl),
    tx: tx === undefined ? d.tx : tx === 'on',
    cross: cross ?? d.cross,
    dir: dir ?? d.dir,
  }
}

export function hasRadio2Params(s: Radio2Settings): boolean {
  return validateRadio2Params(s) === null
}

export type Radio2Error = 'params' | 'period' | 'window' | 'wait' | 'ttl' | 'no_params'

const within = (v: number, r: { min: number; max: number }) => Number.isFinite(v) && v >= r.min && v <= r.max
const intWithin = (v: number, r: { min: number; max: number }) => Number.isInteger(v) && within(v, r)

function validateRadio2Params(s: Radio2Settings): 'params' | null {
  const L = RADIO2_LIMITS
  return within(s.freq, L.freq) && within(s.bw, L.bw) && intWithin(s.sf, L.sf) && intWithin(s.cr, L.cr) ? null : 'params'
}

/** The first setting the firmware would refuse, or null. */
export function validateRadio2(s: Radio2Settings): Radio2Error | null {
  const L = RADIO2_LIMITS
  const paramsSet = s.freq !== 0 || s.bw !== 0 || s.sf !== 0 || s.cr !== 0
  if (paramsSet && validateRadio2Params(s)) return 'params'
  if (!intWithin(s.period, L.period)) return 'period'
  if (!intWithin(s.window, L.window)) return 'window'
  if (!intWithin(s.wait, L.wait)) return 'wait'
  if (!intWithin(s.ttl, L.ttl)) return 'ttl'
  if (s.enabled && !paramsSet) return 'no_params'
  return null
}

/** Firmware number format: no trailing zeros (`869.618`, `62.5`, `125`). */
function fmt(n: number): string {
  return String(Math.round(n * 1000) / 1000)
}

/**
 * Commands turning `base` into `next`. Out-of-range values are not sent (the panel
 * says why). `off` goes first and `on` last, so the schedule never runs a half-set
 * configuration; params go before everything else since `on` needs them.
 */
export function buildRadio2Commands(next: Radio2Settings, base: Radio2Settings): string[] {
  const L = RADIO2_LIMITS
  const cmds: string[] = []
  if (!next.enabled && base.enabled) cmds.push('radio2 off')
  const paramsChanged = next.freq !== base.freq || next.bw !== base.bw || next.sf !== base.sf || next.cr !== base.cr
  if (paramsChanged && hasRadio2Params(next)) {
    cmds.push(`radio2 params ${fmt(next.freq)},${fmt(next.bw)},${next.sf},${next.cr}`)
  }
  if (next.period !== base.period && intWithin(next.period, L.period)) cmds.push(`radio2 period ${next.period}`)
  if (next.window !== base.window && intWithin(next.window, L.window)) cmds.push(`radio2 window ${next.window}`)
  if (next.wait !== base.wait && intWithin(next.wait, L.wait)) cmds.push(`radio2 wait ${next.wait}`)
  if (next.ttl !== base.ttl && intWithin(next.ttl, L.ttl)) cmds.push(`radio2 ttl ${next.ttl}`)
  if (next.tx !== base.tx) cmds.push(`radio2 tx ${next.tx ? 'on' : 'off'}`)
  if (next.cross !== base.cross) cmds.push(`radio2 cross ${next.cross}`)
  if (next.dir !== base.dir) cmds.push(`radio2 dir ${next.dir}`)
  if (next.enabled && !base.enabled && (hasRadio2Params(next))) cmds.push('radio2 on')
  return cmds
}

export interface Radio2Status {
  state: 'off' | 'home' | 'waiting' | 'alt'
  nextSecs: number | null
  queue: number | null
  queueMax: number | null
  windowsRun: number | null
  windowsSkipped: number | null
  windowsCut: number | null
  dropFull: number | null
  dropExpired: number | null
  dropListen: number | null
  dropPool: number | null
  /** Max packet airtime when the window is shorter than twice it (WARN). */
  warnMaxPktMs: number | null
}

/**
 * Parse `radio2 status`:
 * `> alt, next 12s, q 1/16, win 5/1/0 run/skip/cut, drop 0/0/0/0 full/exp/listen/pool[, WARN window < 2x max pkt 1234ms]`.
 * A reply cut at 160 bytes leaves the missing tail null. Null when not a status line.
 */
export function parseRadio2Status(reply: string): Radio2Status | null {
  const s = strip(reply)
  const st = s.match(/^(off|home|waiting|alt)\b/i)
  if (!st) return null
  const pair = s.match(/q\s+(\d+)\/(\d+)/i)
  const win = s.match(/win\s+(\d+)\/(\d+)\/(\d+)/i)
  const drop = s.match(/drop\s+(\d+)\/(\d+)\/(\d+)\/(\d+)/i)
  const n = (m: RegExpMatchArray | null, i: number) => (m ? parseInt(m[i], 10) : null)
  return {
    state: st[1].toLowerCase() as Radio2Status['state'],
    nextSecs: n(s.match(/next\s+(\d+)s/i), 1),
    queue: n(pair, 1),
    queueMax: n(pair, 2),
    windowsRun: n(win, 1),
    windowsSkipped: n(win, 2),
    windowsCut: n(win, 3),
    dropFull: n(drop, 1),
    dropExpired: n(drop, 2),
    dropListen: n(drop, 3),
    dropPool: n(drop, 4),
    warnMaxPktMs: n(s.match(/WARN window < 2x max pkt\s+(\d+)ms/i), 1),
  }
}

export interface Radio2Stats {
  rxHome: number; rxAlt: number
  txHome: number; txAlt: number
  airHomeSecs: number | null; airAltSecs: number | null
  crossIn: number | null; crossOut: number | null
}

/** Parse `radio2 stats`: `> rx 10/2, tx 5/1, air 30/2s home/alt, cross in 3 out 4`. */
export function parseRadio2Stats(reply: string): Radio2Stats | null {
  const s = strip(reply)
  const rx = s.match(/rx\s+(\d+)\/(\d+)/i)
  const tx = s.match(/tx\s+(\d+)\/(\d+)/i)
  if (!rx || !tx) return null
  const air = s.match(/air\s+(\d+)\/(\d+)s/i)
  const cross = s.match(/cross\s+in\s+(\d+)\s+out\s+(\d+)/i)
  return {
    rxHome: parseInt(rx[1], 10), rxAlt: parseInt(rx[2], 10),
    txHome: parseInt(tx[1], 10), txAlt: parseInt(tx[2], 10),
    airHomeSecs: air ? parseInt(air[1], 10) : null, airAltSecs: air ? parseInt(air[2], 10) : null,
    crossIn: cross ? parseInt(cross[1], 10) : null, crossOut: cross ? parseInt(cross[2], 10) : null,
  }
}

const num = (v: unknown, r: { min: number; max: number }, fallback: number, int = true): number => {
  const n = typeof v === 'number' ? v : NaN
  if (!Number.isFinite(n) || !within(n, r)) return fallback
  return int ? Math.round(n) : n
}

/** The backup's radio2 block, sanitised onto the live settings. */
export function sanitizeImportedRadio2(raw: unknown, live: Radio2Settings): Radio2Settings {
  if (!raw || typeof raw !== 'object') return cloneRadio2Settings(live)
  const r = raw as Record<string, unknown>
  const L = RADIO2_LIMITS
  const out: Radio2Settings = {
    enabled: typeof r.enabled === 'boolean' ? r.enabled : live.enabled,
    freq: num(r.freq, L.freq, live.freq, false),
    bw: num(r.bw, L.bw, live.bw, false),
    sf: num(r.sf, L.sf, live.sf),
    cr: num(r.cr, L.cr, live.cr),
    period: num(r.period, L.period, live.period),
    window: num(r.window, L.window, live.window),
    wait: num(r.wait, L.wait, live.wait),
    ttl: num(r.ttl, L.ttl, live.ttl),
    tx: typeof r.tx === 'boolean' ? r.tx : live.tx,
    cross: (RADIO2_CROSS as readonly unknown[]).includes(r.cross) ? r.cross as Radio2Cross : live.cross,
    dir: (RADIO2_DIR as readonly unknown[]).includes(r.dir) ? r.dir as Radio2Dir : live.dir,
  }
  // A half-valid params block falls back to the live params as a whole.
  if (!hasRadio2Params(out)) { out.freq = live.freq; out.bw = live.bw; out.sf = live.sf; out.cr = live.cr }
  if (out.enabled && !hasRadio2Params(out)) out.enabled = false
  return out
}
