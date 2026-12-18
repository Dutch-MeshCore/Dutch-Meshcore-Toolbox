#!/usr/bin/env node
// Builds public/repeater-map.json: the repeaters the public MeshCore map knows in and
// around the Benelux, for the geofence generator (#/geofence). The map API only allows
// its own site as a browser origin (CORS), and the full list is over 60 MB, so the
// toolbox cannot fetch it client-side; this runs daily in a GitHub Action instead.
//
// Only what the generator needs is kept: an 8-hex-digit ID prefix (never the full
// public key), the advertised name, position and the day of the last advert. Nodes that
// have not advertised for 60 days, and positions of 0,0, are left out.
//
//   node scripts/update-repeater-map.js            fetch from the map API
//   node scripts/update-repeater-map.js nodes.json read a saved copy instead

import { readFile, writeFile } from 'node:fs/promises'

const SOURCE = 'https://map.meshcore.io/api/v1/nodes'
const OUT = new URL('../public/repeater-map.json', import.meta.url)
// Benelux plus a margin into France and Germany.
const BBOX = { south: 49.4, west: 2.4, north: 53.7, east: 7.3 }
const MAX_AGE_DAYS = 60
const REPEATER = 2
// Fewer than this means the source is broken; keep the old file.
const MIN_EXPECTED = 200

async function load() {
  const file = process.argv[2]
  if (file) return JSON.parse(await readFile(file, 'utf8'))
  const res = await fetch(SOURCE, { headers: { 'User-Agent': 'dmc-toolbox-repeater-map (+https://github.com/Dutch-MeshCore/Dutch-Meshcore-Toolbox)' } })
  if (!res.ok) throw new Error(`${SOURCE}: HTTP ${res.status}`)
  return res.json()
}

// The repo keeps no em-dashes (U+2014), also not in data it commits: an en-dash stands in.
function cleanName(v) {
  return String(v ?? '').replace(/\u2014/g, '\u2013').slice(0, 32)
}

function round(v) {
  return Math.round(v * 100000) / 100000
}

async function main() {
  const nodes = await load()
  if (!Array.isArray(nodes)) throw new Error('unexpected reply: not a list')
  const cutoff = Date.now() - MAX_AGE_DAYS * 86400e3
  const byId = new Map()
  for (const n of nodes) {
    if (n?.type !== REPEATER || typeof n.public_key !== 'string' || !/^[0-9a-fA-F]{8}/.test(n.public_key)) continue
    const lat = Number(n.adv_lat)
    const lon = Number(n.adv_lon)
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) continue
    if (lat < BBOX.south || lat > BBOX.north || lon < BBOX.west || lon > BBOX.east) continue
    const seen = Date.parse(n.last_advert)
    if (!Number.isFinite(seen) || seen < cutoff) continue
    const id = n.public_key.slice(0, 8).toUpperCase()
    const entry = { id, name: cleanName(n.adv_name), lat: round(lat), lon: round(lon), seen: new Date(seen).toISOString().slice(0, 10) }
    // The same key listed twice: keep the newest advert.
    const old = byId.get(id)
    if (!old || old.seen < entry.seen) byId.set(id, entry)
  }
  const repeaters = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id))
  if (repeaters.length < MIN_EXPECTED) {
    console.error(`Only ${repeaters.length} repeaters; not writing the list.`)
    process.exit(1)
  }
  const out = {
    source: SOURCE,
    generated: new Date().toISOString().slice(0, 10),
    bbox: BBOX,
    maxAgeDays: MAX_AGE_DAYS,
    repeaters,
  }
  await writeFile(OUT, JSON.stringify(out) + '\n')
  console.log(`Wrote ${repeaters.length} repeaters.`)
}

main().catch(err => { console.error(err); process.exit(1) })
