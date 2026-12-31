// What one MeshWave photo costs a MeshCore mesh, for the page /mesh-photos, at the two radio settings that
// are common in Europe. Airtime: 62.5 kHz, a preamble of 32 symbols (MeshCore uses that up to SF8).

/** The ten photos of 23 November to 31 December 2026 whose size we could read, from small to large: bytes in
 *  the file, and messages on the air (a long sender name leaves room for less, so it takes more of them). */
export const PHOTOS = [
  { bytes: 1563, messages: 19 }, { bytes: 1913, messages: 22 }, { bytes: 1913, messages: 22 }, { bytes: 2173, messages: 25 },
  { bytes: 2337, messages: 39 }, { bytes: 2458, messages: 28 }, { bytes: 3309, messages: 37 }, { bytes: 3977, messages: 44 },
  { bytes: 4133, messages: 67 }, { bytes: 4806, messages: 52 },
] as const

/** The largest photo, the one the page explains: an announcement and 51 data messages (26 blocks; the last one needs only one). */
export const PHOTO_MESSAGES = 52

/** Transmit time that a radio may use on 869.4-869.65 MHz: percent, and seconds in one hour. */
export const LIMIT_PCT = 10
export const LIMIT_S = 360

export type Sf = 7 | 8

export interface RadioLoad {
  sf: Sf
  cr: number
  /** Airtime of the largest photo for one transmitter, in seconds. */
  photoAir: number
  /** The same for a middle-sized photo: the median of the ten in PHOTOS. */
  middleAir: number
  /** Airtime of an average Public message at this setting, in seconds. */
  messageAir: number
  /** Airtime of the Dutch Public messages of one hour (882 in 23.1 hours), at this setting, in seconds. */
  publicHourAir: number
  /** Medians of the relaying observers on 868 MHz, 31 December 2026: own transmit time and channel busy, in percent. */
  own: number
  busy: number
  /** How many copies of a packet such an observer hears. */
  copies: number
}

/** SF7: 108 relaying observers. SF8: 362, nine out of ten at CR8. Messages: 1,930 at SF7 and 7,058 at SF8. */
export const RADIO: Record<Sf, RadioLoad> = {
  7: { sf: 7, cr: 5, photoAir: 33.3, middleAir: 18.7, messageAir: .346, publicHourAir: 13.2, own: 2.29, busy: 11.41, copies: 2.84 },
  8: { sf: 8, cr: 8, photoAir: 89.2, middleAir: 49.8, messageAir: .895, publicHourAir: 34, own: 1.75, busy: 7.63, copies: 2.1 },
}

/** A repeater's own transmit time, in percent, with this many photos an hour. */
export const ownPct = (r: RadioLoad, photos: number) => r.own + photos * r.photoAir / 36
/** How much of the time the channel is busy around that repeater, in percent (over 100: more than fits).
 *  The repeater sends each packet once and hears its copies. */
export const busyPct = (r: RadioLoad, photos: number) => r.busy + photos * r.photoAir * (1 + r.copies) / 36
/** The share of packets that no other packet overlaps, in percent (random arrivals: e^-2G). */
export const cleanPct = (r: RadioLoad, photos: number) => 100 * Math.exp(-busyPct(r, photos) / 50)

/** Seconds of the hourly limit that ordinary traffic uses. */
export const ordinaryS = (r: RadioLoad) => LIMIT_S * r.own / LIMIT_PCT
/** Whole photos that still fit in the hourly limit next to ordinary traffic. */
export const photosThatFit = (r: RadioLoad) => Math.floor((LIMIT_S - ordinaryS(r)) / r.photoAir)

/** Photos an hour in the busy evening: half of the day's photos in four hours. `reach` in percent. */
export const photosPerHour = (people: number, perDay: number, reach: number) => people * perDay * reach / 100 / 8

/** What a real repeater at SF7 reported: its transmit time in percent, minute by minute, 30 December 2026,
 *  20:31 to 21:02 UTC. The photo came by in the 17th minute; the rest is ordinary traffic. */
export const MINUTES = [1, 3, 2, 2, 2, 2, 3, 4, 1, 4, 1, 3, 0, 2, 3, 3, 15, 1, 0, 1, 3, 2, 1, 2, 1, 4, 1, 3, 2, 2, 3, 3] as const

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
