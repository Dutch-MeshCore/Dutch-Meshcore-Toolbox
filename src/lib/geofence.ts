// Geofence generator: pick a circle, find the known repeaters inside it, and block
// their path prefixes with `filter path add`. Plain maths and data handling, no UI.
//
// How the firmware matches a prefix (docs/packet_filter_reference.md, "Blocked Path
// Prefixes"): against one path entry at a time, aligned to the packet's path hash size.
// A prefix longer than the entry matches an entry equal to its first bytes, and a prefix
// is never cut down to a 1-byte entry. So a 6-digit prefix A1B2C3 also blocks every
// repeater starting A1B2 on 2-byte-hash traffic, and no prefix of 4+ digits touches
// 1-byte-hash traffic.

import { FILTER_PATH_MAX, type FilterFeatures } from './config/filterCommands'

export interface Repeater {
  /** Upper-case hex: at least the first 8 digits of the public key. */
  id: string
  name: string
  lat: number
  lon: number
  /** Last advert, YYYY-MM-DD, when known. */
  seen?: string
}

export interface LatLon {
  lat: number
  lon: number
}

/** 1-byte prefixes collide nationwide (1 in 256), so a geofence prefix is at least 2 bytes. */
export const MIN_PREFIX_HEX = 4
export const MAX_PREFIX_HEX = 8
export const MAX_RADIUS_KM = 200

const EARTH_KM = 6371.0088

/** Great-circle distance in km (haversine). */
export function distanceKm(a: LatLon, b: LatLon): number {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLon = (b.lon - a.lon) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function isValidLatLon(p: LatLon): boolean {
  return Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180
}

/**
 * The shortest prefix of `id` (even length, MIN_PREFIX_HEX to MAX_PREFIX_HEX digits) that
 * no other known repeater starts with. When even 8 digits are shared, the 8-digit prefix
 * is returned with `unique` false.
 */
export function shortestUniquePrefix(id: string, others: readonly string[]): { prefix: string; unique: boolean } {
  const me = id.toUpperCase()
  for (let len = MIN_PREFIX_HEX; len <= MAX_PREFIX_HEX; len += 2) {
    const p = me.slice(0, len)
    if (!others.some(o => o.toUpperCase() !== me && o.toUpperCase().startsWith(p))) return { prefix: p, unique: true }
  }
  return { prefix: me.slice(0, MAX_PREFIX_HEX), unique: false }
}

export interface FencedRepeater extends Repeater {
  distanceKm: number
  prefix: string
  /** The prefix is unique among the known repeaters. */
  unique: boolean
  /**
   * Repeaters outside the circle the block would also hit: on 2-byte-hash traffic every
   * repeater that shares the first 4 digits, on 3-byte traffic the first 6 (when the
   * prefix is that long).
   */
  alsoHits: { twoByte: Repeater[]; threeByte: Repeater[] }
}

/**
 * The known repeaters inside the circle, nearest first, each with the shortest unique
 * prefix and the repeaters outside the circle that blocking it would also hit.
 */
export function repeatersInCircle(all: readonly Repeater[], centre: LatLon, radiusKm: number): FencedRepeater[] {
  const ids = all.map(r => r.id.toUpperCase())
  const inside = all
    .map(r => ({ r, d: distanceKm(centre, r) }))
    .filter(x => x.d <= radiusKm)
    .sort((a, b) => a.d - b.d || a.r.id.localeCompare(b.r.id))
  const insideIds = new Set(inside.map(x => x.r.id.toUpperCase()))
  const outside = all.filter(r => !insideIds.has(r.id.toUpperCase()))
  return inside.map(({ r, d }) => {
    const { prefix, unique } = shortestUniquePrefix(r.id, ids)
    const id = r.id.toUpperCase()
    return {
      ...r,
      distanceKm: d,
      prefix,
      unique,
      alsoHits: {
        twoByte: outside.filter(o => o.id.toUpperCase().startsWith(id.slice(0, 4))),
        threeByte: prefix.length >= 6 ? outside.filter(o => o.id.toUpperCase().startsWith(id.slice(0, 6))) : [],
      },
    }
  })
}

/** The default choice when the circle holds more repeaters than the firmware list: the N nearest. */
export function nearest(fenced: readonly FencedRepeater[], n: number = FILTER_PATH_MAX): string[] {
  return fenced.slice(0, n).map(r => r.id)
}

/** `filter path add` lines for the chosen repeaters, in the order given, without duplicates. */
export function geofenceCommands(fenced: readonly FencedRepeater[], chosen: readonly string[]): string[] {
  const prefixes = geofencePrefixes(fenced, chosen)
  return prefixes.map(p => `filter path add ${p}`)
}

export function geofencePrefixes(fenced: readonly FencedRepeater[], chosen: readonly string[]): string[] {
  const out: string[] = []
  for (const id of chosen) {
    const r = fenced.find(f => f.id === id)
    if (r && !out.includes(r.prefix)) out.push(r.prefix)
  }
  return out
}

/**
 * TODO(first-hops): a "first hops only" path mode is being added to the firmware (name not
 * final, something like `filter path origin <1-3>`). When that PR is open or merged, detect
 * it in readFilterFromDevice like the #131/#132 features, add a FilterFeatures flag and a
 * FilterSettings field, and return that flag here. Until then the toggle stays hidden.
 */
export function supportsFirstHops(features: FilterFeatures | null | undefined): boolean {
  void features
  return false
}

// ---- uploaded lists -------------------------------------------------------------------

/**
 * Read a repeater list the user uploads: JSON (a list, or an object with a `repeaters`
 * list, as public/repeater-map.json) or CSV with a header row. Fields: name, a key
 * (`pubkey`, `public_key`, `key` or `id`, at least 8 hex digits), `lat`/`latitude`,
 * `lon`/`lng`/`longitude`. Rows that do not fit are counted, not fatal.
 */
export function parseRepeaterList(text: string): { repeaters: Repeater[]; skipped: number } {
  const trimmed = text.replace(/^\uFEFF/, '').trim()
  let rows: Record<string, unknown>[] = []
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    let data: unknown
    try { data = JSON.parse(trimmed) } catch { return { repeaters: [], skipped: 0 } }
    const list = Array.isArray(data) ? data : (data as { repeaters?: unknown })?.repeaters
    rows = Array.isArray(list) ? list.filter((r): r is Record<string, unknown> => !!r && typeof r === 'object') : []
  } else {
    rows = parseCsv(trimmed)
  }
  const pick = (r: Record<string, unknown>, keys: string[]) => {
    for (const k of Object.keys(r)) if (keys.includes(k.trim().toLowerCase())) return r[k]
    return undefined
  }
  const byId = new Map<string, Repeater>()
  let skipped = 0
  for (const r of rows) {
    const key = String(pick(r, ['pubkey', 'public_key', 'publickey', 'key', 'id']) ?? '').trim()
    const lat = Number(pick(r, ['lat', 'latitude', 'adv_lat']))
    const lon = Number(pick(r, ['lon', 'lng', 'long', 'longitude', 'adv_lon']))
    if (!/^[0-9a-fA-F]{8}/.test(key) || !isValidLatLon({ lat, lon }) || (lat === 0 && lon === 0)) { skipped++; continue }
    const id = key.slice(0, 8).toUpperCase()
    byId.set(id, { id, name: String(pick(r, ['name', 'adv_name']) ?? '').slice(0, 32), lat, lon })
  }
  return { repeaters: [...byId.values()], skipped }
}

/** A small CSV reader: comma or semicolon separated, double quotes for fields with separators. */
function parseCsv(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter(l => l.trim())
  if (lines.length < 2) return []
  const sep = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ';' : ','
  const split = (line: string) => {
    const out: string[] = []
    let cur = ''
    let q = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (q) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++ } else if (ch === '"') q = false
        else cur += ch
      } else if (ch === '"') q = true
      else if (ch === sep) { out.push(cur); cur = '' }
      else cur += ch
    }
    out.push(cur)
    return out.map(s => s.trim())
  }
  const head = split(lines[0]).map(h => h.toLowerCase())
  return lines.slice(1).map(l => {
    const cells = split(l)
    return Object.fromEntries(head.map((h, i) => [h, cells[i] ?? '']))
  })
}

/** The list the GitHub Action builds (public/repeater-map.json). */
export interface RepeaterMap {
  source: string
  generated: string
  repeaters: Repeater[]
}
