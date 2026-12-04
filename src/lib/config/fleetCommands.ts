// Parsers + command builders for DMC repeater fleet enrolment (`fleet ...`).
// The fleet channel secret and the admin public keys cannot be read back (only
// "set" and 4-byte key ids), so the panel sends enrolment commands directly
// instead of diffing them on Save, and backups do not carry them.

export const FLEET_LEVELS = ['read', 'config', 'admin', 'keys'] as const
export type FleetLevel = typeof FLEET_LEVELS[number]
export const FLEET_TAGS_MAX = 8
export const FLEET_TAGS_LEN = 48
export const FLEET_ACK_SPREAD_MAX = 600

const strip = (s: string): string => s.replace(/^>\s*/, '').trim()

export interface FleetStatus {
  enabled: boolean
  channelSet: boolean
  keys: number
  tags: string[]
  maxLevel: string
  /** Last job: key id, counter and result (`ok`, `err`, `deny`, ...), when one ran. */
  last: { keyId: string; counter: number; status: string } | null
}

/**
 * Parse `fleet` / `fleet status`:
 * `fleet on ch:set keys:2 tags:nl-ut,solar max:config last:a1b2c3d4:7 ok`.
 * Null when the node has no fleet support.
 */
export function parseFleetStatus(reply: string): FleetStatus | null {
  const s = strip(reply)
  const m = s.match(/^fleet\s+(on|off)\s+ch:(set|none)\s+keys:(\d+)\s+tags:(\S+)\s+max:(\S+)/i)
  if (!m) return null
  const last = s.match(/last:([0-9a-f]+):(\d+)\s+(\S+)/i)
  return {
    enabled: m[1].toLowerCase() === 'on',
    channelSet: m[2].toLowerCase() === 'set',
    keys: parseInt(m[3], 10),
    tags: m[4] === '-' ? [] : m[4].split(',').filter(Boolean),
    maxLevel: m[5],
    last: last ? { keyId: last[1].toLowerCase(), counter: parseInt(last[2], 10), status: last[3] } : null,
  }
}

export interface FleetKeySlot {
  slot: 0 | 1
  keyId: string | null
  level: string | null
}

/** Parse `fleet key`: `0:a1b2c3d4 admin 1:-`. */
export function parseFleetKeys(reply: string): FleetKeySlot[] {
  const s = strip(reply)
  const out: FleetKeySlot[] = []
  const re = /([01]):(?:([0-9a-f]{8})\s+(\w+)|-)/gi
  for (let m = re.exec(s); m; m = re.exec(s)) {
    out.push({ slot: (m[1] === '1' ? 1 : 0), keyId: m[2]?.toLowerCase() ?? null, level: m[3] ?? null })
  }
  return out
}

export const FLEET_STAT_KEYS = [
  'rx', 'bad', 'nt', 'dup', 'st', 'sig', 'dn', 'ex', 'rv', 're', 'by', 'run', 'fail', 'ack', 'sup',
] as const
export type FleetStatKey = typeof FLEET_STAT_KEYS[number]

/** Parse `fleet stats`: `rx:3 bad:0 nt:1 ... sup:0`. Null when not a stats line. */
export function parseFleetStats(reply: string): Partial<Record<FleetStatKey, number>> | null {
  const s = strip(reply)
  const out: Partial<Record<FleetStatKey, number>> = {}
  const re = /\b([a-z]+):(\d+)\b/g
  for (let m = re.exec(s); m; m = re.exec(s)) {
    if ((FLEET_STAT_KEYS as readonly string[]).includes(m[1])) out[m[1] as FleetStatKey] = parseInt(m[2], 10)
  }
  return out.rx === undefined ? null : out
}

/** `#name` (at least one character) or a 32/64 hex channel secret. */
export function isValidFleetChannel(v: string): boolean {
  const s = v.trim()
  return (s.startsWith('#') && s.length >= 2 && !/\s/.test(s)) || /^(?:[0-9a-fA-F]{32}|[0-9a-fA-F]{64})$/.test(s)
}

/** A 32-byte Ed25519 public key as 64 hex chars or base64 (padding optional). */
export function isValidFleetPubKey(v: string): boolean {
  const s = v.trim()
  if (/^[0-9a-fA-F]{64}$/.test(s)) return true
  return /^[A-Za-z0-9+/]{43}=?$/.test(s)
}

/** Tags as `fleet tags` takes them: a-z 0-9 . _ - comma separated, up to 8 / 48 chars. */
export function normalizeFleetTags(v: string): string | null {
  const tags = v.split(',').map(t => t.trim()).filter(Boolean)
  if (tags.length > FLEET_TAGS_MAX) return null
  if (!tags.every(t => /^[a-z0-9._-]+$/.test(t))) return null
  const joined = tags.join(',')
  return joined.length > FLEET_TAGS_LEN ? null : joined
}

export const fleetCmd = {
  status: () => 'fleet status',
  stats: () => 'fleet stats',
  keys: () => 'fleet key',
  enable: (on: boolean) => `fleet ${on ? 'on' : 'off'}`,
  channel: (v: string) => `fleet channel ${v.trim()}`,
  keySet: (slot: 0 | 1, pub: string, level: FleetLevel) => `fleet key set ${slot} ${pub.trim()} ${level}`,
  keyDel: (slot: 0 | 1) => `fleet key del ${slot}`,
  tags: (tags: string) => `fleet tags ${tags || '-'}`,
  maxLevel: (level: FleetLevel) => `fleet maxlevel ${level}`,
  ackSpread: (secs: number) => `fleet ack.spread ${secs}`,
}

/** True when a fleet command reply reports success (`OK...` or a plain list). */
export function isFleetOk(reply: string): boolean {
  return /^OK\b/i.test(strip(reply))
}
