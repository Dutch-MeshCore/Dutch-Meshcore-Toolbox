// MeshCore FUOTA: third-party repeater firmware by Marcel Verdult (not DMC firmware).
// Its images come live from the project's own list on GitHub Pages; nothing of it is copied
// into this repository. Before a DFU zip is flashed, its SHA-256 must match the list and its
// manifest must hold only an application (no bootloader, no SoftDevice) for the right SoftDevice.
import * as zip from '@zip.js/zip.js'

/** The machine-readable image list (CORS: Access-Control-Allow-Origin *). */
export const FUOTA_LIST_URL = 'https://marcelverdult.github.io/meshcore_fuota/firmware/firmware.json'
export const FUOTA_SITE = 'https://meshcore-fuota.de/'
export const FUOTA_CHANGELOG = 'https://meshcore-fuota.de/changelog.html'
export const FUOTA_REPO = 'https://github.com/marcelverdult/meshcore_fuota'
export const FUOTA_ISSUES = `${FUOTA_REPO}/issues`
/** Where the release notes ask for reports, first choice first. */
export const FUOTA_TELEGRAM = 'https://t.me/meshcorede/37922'
export const FUOTA_DISCORD = 'https://discord.gg/Yaq3HEMfhk'
/** The attribution the project's CC BY 4.0 text licence asks for. */
export const FUOTA_ATTRIBUTION = 'MeshCore FUOTA, github.com/marcelverdult/meshcore_fuota'

const UF2_PREFIX = `${FUOTA_REPO}/releases/download/`

/** Releases the project marked deprecated: never offered, even if the list still names them. */
export const FUOTA_DEPRECATED_TAGS = ['v1.18.0-fuota5']

/**
 * Boards on which the v1.19.0-fuota6 release notes report the over-the-air update as tested on
 * the bench (a 1.18.0-fuota5 node took the 1.19 campaign over LoRa). Flashing the seed images
 * themselves is not confirmed on any device; every other board is built but untested.
 */
export const FUOTA_OTA_TESTED = ['faketec', 'p1']

/** The S140 SoftDevices the images are built for, with the firmware ID a DFU init packet asks for. */
export const SOFTDEVICE_FWID: Record<string, number> = {
  '6.1.1': 0x00b6,
  '7.3.0': 0x0123,
}

export interface FuotaImage {
  board: string
  name: string
  softdevice: string
  version: string
  tag: string
  /** The DFU zip, a plain file name next to the list. */
  file: string
  sha256: string
  /** The .uf2 on the GitHub release, for the drag-and-drop route; absent when not a release link. */
  uf2?: string
  /** The over-the-air update was tested on the bench with this board (not the seed flash itself). */
  otaTested: boolean
}

function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : ''
}

/**
 * The seed images of the list that can be offered: a known SoftDevice, a plain zip file name,
 * a SHA-256, a release the list names and that is not deprecated. Base, test and odd entries
 * are left out. Sorted by board name.
 */
export function parseFuotaList(data: unknown): FuotaImage[] {
  if (!data || typeof data !== 'object') return []
  const d = data as { releases?: unknown; images?: unknown }
  const releases = d.releases && typeof d.releases === 'object' ? Object.keys(d.releases) : []
  if (!Array.isArray(d.images)) return []
  const out: FuotaImage[] = []
  const seen = new Set<string>()
  for (const raw of d.images) {
    if (!raw || typeof raw !== 'object') continue
    const r = raw as Record<string, unknown>
    const board = str(r.board)
    const tag = str(r.tag)
    const file = str(r.file)
    const sha256 = str(r.sha256).toLowerCase()
    const softdevice = str(r.softdevice)
    if (!/^[a-z0-9_]+$/.test(board) || seen.has(board)) continue
    if (str(r.package) !== 'seed' || r.test === true) continue
    if (!releases.includes(tag) || FUOTA_DEPRECATED_TAGS.includes(tag)) continue
    if (!(softdevice in SOFTDEVICE_FWID)) continue
    if (!/^[A-Za-z0-9._-]+\.zip$/.test(file)) continue
    if (!/^[0-9a-f]{64}$/.test(sha256)) continue
    const uf2 = str(r.uf2)
    seen.add(board)
    out.push({
      board,
      name: str(r.name) || board,
      softdevice,
      version: str(r.version) || tag.replace(/^v/, ''),
      tag,
      file,
      sha256,
      uf2: uf2.startsWith(UF2_PREFIX) && uf2.endsWith('.uf2') ? uf2 : undefined,
      otaTested: FUOTA_OTA_TESTED.includes(board),
    })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

/** Where the DFU zip is served: next to the list. */
export function fuotaZipUrl(img: Pick<FuotaImage, 'file'>, listUrl = FUOTA_LIST_URL): string {
  return new URL(img.file, listUrl).href
}

export async function fetchFuotaList(fetchFn: typeof fetch = fetch): Promise<FuotaImage[]> {
  const resp = await fetchFn(FUOTA_LIST_URL, { cache: 'no-cache' })
  if (!resp.ok) throw new Error(`FUOTA list ${resp.status}`)
  return parseFuotaList(await resp.json())
}

export async function sha256Hex(data: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

export type ZipProblem = 'sha256' | 'manifest' | 'not_app_only' | 'softdevice'

/**
 * Why this DFU zip must not be flashed for this image, or null when it is fine:
 * the SHA-256 differs from the list, the zip has no readable manifest, it carries a
 * bootloader or SoftDevice, or its init packet asks for another SoftDevice.
 */
export async function checkFuotaZip(data: ArrayBuffer, img: Pick<FuotaImage, 'sha256' | 'softdevice'>): Promise<ZipProblem | null> {
  if ((await sha256Hex(data)) !== img.sha256) return 'sha256'
  let manifest: unknown
  try {
    const reader = new zip.ZipReader(new zip.BlobReader(new Blob([data])), { useWebWorkers: false })
    const entries = await reader.getEntries()
    const entry = entries.find(e => e.filename === 'manifest.json')
    if (!entry || entry.directory) return 'manifest'
    manifest = JSON.parse(await entry.getData(new zip.TextWriter()))
    await reader.close()
  } catch {
    return 'manifest'
  }
  const m = (manifest as { manifest?: Record<string, unknown> })?.manifest
  if (!m || typeof m !== 'object' || !m.application) return 'manifest'
  if (Object.keys(m).some(k => k !== 'application' && k !== 'dfu_version')) return 'not_app_only'
  const req = (m.application as { init_packet_data?: { softdevice_req?: unknown } }).init_packet_data?.softdevice_req
  const want = SOFTDEVICE_FWID[img.softdevice]
  if (Array.isArray(req) && req.length > 0 && !req.includes(want)) return 'softdevice'
  return null
}

/** Whether a `ver` reply is from FUOTA firmware rather than DMC or stock MeshCore. */
export function isFuotaVersion(ver: string | undefined | null): boolean {
  return !!ver && /fuota/i.test(ver)
}
