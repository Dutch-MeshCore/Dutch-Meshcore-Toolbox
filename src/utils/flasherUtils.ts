import type { FlasherDevice, DeviceGroups, DeviceFirmware, FlasherRoleDef } from '../types'

export function groupDevicesByClass(devices: FlasherDevice[]): DeviceGroups {
  return devices.reduce<DeviceGroups>((acc, device) => {
    const key = device.class
    if (!acc[key]) acc[key] = []
    acc[key]!.push(device)
    return acc
  }, {})
}

export function groupDevicesByMaker(devices: FlasherDevice[]): Record<string, FlasherDevice[]> {
  return devices.reduce<Record<string, FlasherDevice[]>>((acc, device) => {
    const key = device.maker
    if (!acc[key]) acc[key] = []
    acc[key]!.push(device)
    return acc
  }, {})
}

export function filterDevices(devices: FlasherDevice[], query: string): FlasherDevice[] {
  if (!query.trim()) return devices
  const q = query.toLowerCase()
  return devices.filter(d => d.name.toLowerCase().includes(q))
}

export function firmwareHasData(fw: DeviceFirmware): boolean {
  const first = Object.keys(fw.version ?? {})[0]
  if (!first) return false
  return (fw.version[first]?.files?.length ?? 0) > 0
}

export function getRoleFwValue(
  fw: DeviceFirmware,
  roleMap: Record<string, FlasherRoleDef>,
  key: keyof (DeviceFirmware & FlasherRoleDef)
): string {
  const role = roleMap[fw.role] ?? {} as FlasherRoleDef
  return ((fw as unknown) as Record<string, unknown>)[key as string] as string
    ?? ((role as unknown) as Record<string, unknown>)[key as string] as string
    ?? ''
}

const VERSION_LABEL = /^v?(\d+(?:\.\d+)*)(-[A-Za-z][\w.]*)?(.*)$/

/**
 * Compare two version labels ("1.16.0", "v1.18.0.1-dev – App update") so the newest
 * sorts first. Numbers are compared numerically (16 > 9); a pre-release ("-dev") sorts
 * below the stable release of the same version, so a list never opens on a dev build
 * while its stable release exists. Anything else falls back to a string compare.
 */
export function compareVersionsDesc(a: string, b: string): number {
  const ma = a.match(VERSION_LABEL)
  const mb = b.match(VERSION_LABEL)
  if (!ma || !mb) return b.localeCompare(a)

  const na = ma[1].split('.').map(Number)
  const nb = mb[1].split('.').map(Number)
  for (let i = 0; i < Math.max(na.length, nb.length); i++) {
    const diff = (nb[i] ?? 0) - (na[i] ?? 0)
    if (diff !== 0) return diff
  }

  const preA = ma[2] ?? ''
  const preB = mb[2] ?? ''
  if (preA !== preB) {
    if (!preA) return -1
    if (!preB) return 1
    // The poll test channel is a side track: below the dev build of the same version.
    if ((preA === '-poll') !== (preB === '-poll')) return preA === '-poll' ? 1 : -1
    return preB.localeCompare(preA, undefined, { numeric: true })
  }
  return mb[3].localeCompare(ma[3])
}

/** Sort version strings newest-first (latest version at the top). */
export function sortVersionsDesc(versions: string[]): string[] {
  return [...versions].sort(compareVersionsDesc)
}

export type VersionChannel = 'stable' | 'dev'

/**
 * Whether a version label names a stable release or a dev build. Any pre-release suffix
 * counts as dev ("-dev", "-pre8"). Null when the label is not a version, such as the
 * "custom" entry of an uploaded file.
 */
export function versionChannel(label: string): VersionChannel | null {
  const m = label.match(VERSION_LABEL)
  if (!m) return null
  return m[2] ? 'dev' : 'stable'
}

/** Which builds the flasher offers: every version, or only stable releases or only dev builds. */
export type ChannelFilter = 'all' | VersionChannel
export const CHANNEL_FILTERS: ChannelFilter[] = ['all', 'stable', 'dev']

/** The versions of one channel. A label that is not a version ("custom") stays in every channel. */
export function versionsInChannel(versions: string[], channel: ChannelFilter): string[] {
  if (channel === 'all') return versions
  return versions.filter(v => {
    const c = versionChannel(v)
    return c === null || c === channel
  })
}

/** The text of a version in a dropdown: the label followed by its channel, "1.18.0.1 (stable)". */
export function versionOptionLabel(label: string, names: Record<VersionChannel, string>): string {
  const channel = versionChannel(label)
  return channel ? `${label} (${names[channel]})` : label
}

export function getFirmwarePath(file: { name: string }, staticPath: string, base: string): string {
  if (file.name.startsWith('http://') || file.name.startsWith('https://')) return file.name
  if (file.name.startsWith('/')) return base + file.name
  return `${base}${staticPath}/${file.name}`
}

/**
 * Base for firmware file names that are not absolute URLs. No list carries such a name
 * any more, and the host no longer resolves (checked 2026-12-01), so this never serves
 * a file. It stays because FlashOptions.tsx and useFlasher.ts still pass it along.
 */
export const FLASHER_BASE_URL = 'https://flasher.dutchmeshcore.nl'

/**
 * GitHub *release-asset* downloads (github.com/.../releases/download/...) don't send
 * `Access-Control-Allow-Origin`, so the in-browser flasher can't `fetch()` them to
 * flash from the list. We proxy them through a Cloudflare Pages Function served
 * same-origin at `/fw-proxy` (see functions/fw-proxy.js) – same-origin means the
 * browser applies no CORS at all.
 *
 * Set to '' to disable (release-hosted firmware then only flashes via the
 * "Custom firmware" upload – download + local file, no fetch).
 */
export const FIRMWARE_CORS_PROXY = '/fw-proxy'

/**
 * Route GitHub release-download URLs through `FIRMWARE_CORS_PROXY`. Other URLs
 * (raw.githubusercontent.com – already CORS-enabled – and same-origin/relative
 * paths) are returned unchanged. Local files never reach here (no fetch).
 */
export function firmwareFetchUrl(url: string, proxy: string = FIRMWARE_CORS_PROXY): string {
  if (!proxy) return url
  const isGithubRelease = /^https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/download\//.test(url)
  return isGithubRelease ? `${proxy.replace(/\/+$/, '')}?url=${encodeURIComponent(url)}` : url
}
