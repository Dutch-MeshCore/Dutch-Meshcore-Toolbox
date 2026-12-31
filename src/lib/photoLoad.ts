// What one MeshWave photo costs a MeshCore mesh, for the page /mesh-photos. All numbers are for the Dutch
// radio settings: SF7, 62.5 kHz, CR5, a preamble of 32 symbols.

/** The photo we measured: an announcement and 51 data messages (26 blocks; the last one needs only one). */
export const PHOTO_MESSAGES = 52
/** Airtime of that photo for one transmitter, in seconds. */
export const PHOTO_AIR_S = 33.3
/** Airtime of an average message on the Dutch Public channel, in seconds. */
export const MESSAGE_AIR_S = 0.346
/** Airtime of all messages on the Dutch Public channel in one hour, in seconds (882 messages in 23.1 hours). */
export const PUBLIC_HOUR_AIR_S = 13.2

/** Transmit time that a radio may use on 869.4-869.65 MHz: percent, and seconds in one hour. */
export const LIMIT_PCT = 10
export const LIMIT_S = 360

/** Medians of 108 relaying observers on 868 MHz, 31 December 2026: own transmit time and channel busy, in percent. */
const OWN_NOW = 2.29
const BUSY_NOW = 11.41
/** A repeater sends a packet once and hears it 2.84 times. */
const ON_AIR = 1 + 2.84

/** A repeater's own transmit time, in percent, with this many photos an hour. */
export const ownPct = (photos: number) => OWN_NOW + photos * PHOTO_AIR_S / 36
/** How much of the time the channel is busy around that repeater, in percent (over 100: more than fits). */
export const busyPct = (photos: number) => BUSY_NOW + photos * PHOTO_AIR_S * ON_AIR / 36
/** The share of packets that no other packet overlaps, in percent (random arrivals: e^-2G). */
export const cleanPct = (photos: number) => 100 * Math.exp(-busyPct(photos) / 50)

/** Seconds of the hourly limit that ordinary traffic uses. */
export const ORDINARY_S = LIMIT_S * OWN_NOW / LIMIT_PCT
/** Whole photos that still fit in the hourly limit next to ordinary traffic. */
export const PHOTOS_THAT_FIT = Math.floor((LIMIT_S - ORDINARY_S) / PHOTO_AIR_S)

/** Photos an hour in the busy evening: half of the day's photos in four hours. `reach` in percent. */
export const photosPerHour = (people: number, perDay: number, reach: number) => people * perDay * reach / 100 / 8

export type PartKind = 'announcement' | 'hidden' | 'picture'
/** What each of the 52 messages carries. Bytes 20 to 3597 of the 4,806 are metadata (Exif and colour profile). */
export const PHOTO_PARTS: PartKind[] = ['announcement']
for (let block = 0; block < 26; block++) {
  for (const [from, to] of block < 25 ? [[0, 91], [91, 192]] : [[0, 6]]) {
    const start = block * 192 + from
    const end = block * 192 + to
    const hidden = Math.min(end, 3597) - Math.max(start, 20)
    PHOTO_PARTS.push(hidden > (end - start) / 2 ? 'hidden' : 'picture')
  }
}

// ── The mesh of the animation ─────────────────────────────────────────────────────────────────────

/** 30 repeaters at fixed places, as fractions of the width and height. */
export const NODES: readonly (readonly [number, number])[] = [
  [.05, .3], [.08, .72], [.15, .5], [.17, .16], [.21, .84], [.25, .36], [.28, .62], [.33, .12], [.35, .85], [.38, .45],
  [.42, .26], [.44, .68], [.49, .1], [.5, .88], [.52, .48], [.57, .28], [.59, .7], [.64, .11], [.65, .9], [.68, .47],
  [.72, .27], [.74, .7], [.79, .12], [.81, .88], [.83, .5], [.87, .3], [.89, .72], [.94, .14], [.95, .9], [.96, .5],
]
const near = (a: number, b: number) =>
  Math.hypot((NODES[a][0] - NODES[b][0]) * 1.9, NODES[a][1] - NODES[b][1]) < .43

/** Pairs of repeaters that hear each other. */
export const LINKS: [number, number][] = NODES.flatMap((_, a) =>
  NODES.flatMap((_, b): [number, number][] => (a < b && near(a, b) ? [[a, b]] : [])))

/** For each repeater, after how many hops a packet that starts at `from` gets there. */
export function hopsFrom(from: number): number[] {
  const hops = NODES.map(() => -1)
  hops[from] = 0
  const queue = [from]
  for (let a = queue.shift(); a !== undefined; a = queue.shift()) {
    for (let b = 0; b < NODES.length; b++) {
      if (hops[b] < 0 && near(a, b)) {
        hops[b] = hops[a] + 1
        queue.push(b)
      }
    }
  }
  return hops
}
