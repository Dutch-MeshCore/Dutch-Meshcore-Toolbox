import type { RadioPreset } from '../types'
import { VAR_MIN_VERSION, VAR_ROLES } from '../types'
import { NL_RADIO } from '../data/radio'

export function parseFirmwareVersion(verString: string): [number, number, number] {
  const match = verString.match(/v?(\d+)\.(\d+)\.(\d+)/)
  if (!match) return [0, 0, 0]
  return [parseInt(match[1]), parseInt(match[2]), parseInt(match[3])]
}

export function versionAtLeast(
  current: [number, number, number],
  required: [number, number, number]
): boolean {
  for (let i = 0; i < 3; i++) {
    if (current[i] > required[i]) return true
    if (current[i] < required[i]) return false
  }
  return true
}

/**
 * Whether the connected node has this setting: its firmware is new enough
 * (VAR_MIN_VERSION) and, for role-bound settings (VAR_ROLES), it runs that role.
 */
export function varSupported(key: string, fwVer: [number, number, number], role: string): boolean {
  const req = VAR_MIN_VERSION[key]
  if (req && !versionAtLeast(fwVer, req)) return false
  const roles = VAR_ROLES[key]
  return !roles || roles.includes(role)
}

export function afToDutyCycle(af: number): number {
  return Math.round(100 / (Number(af) + 1))
}

export function dutyCycleToAf(dc: number): number {
  return parseFloat(((100 / dc) - 1).toFixed(3))
}

/**
 * Command that stores an airtime factor. `set af` refuses anything above 9 (a duty cycle
 * under 10%); `set dutycycle`, since v1.15, takes 1-100.
 */
export function dutyCycleCommand(version: [number, number, number], af: number): string {
  return versionAtLeast(version, [1, 15, 0]) ? `set dutycycle ${afToDutyCycle(af)}` : `set af ${af}`
}

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length
}

/** Longest name an advert can carry (docs/cli_commands.md): 23 bytes with a location, 31 without. */
export function nameMaxBytes(lat: number | string, lon: number | string): number {
  return (Number(lat) !== 0 || Number(lon) !== 0) ? 23 : 31
}

/** `char owner_info[120]` in the firmware, including the terminator. */
export const OWNER_INFO_MAX_BYTES = 119

export function ownerInfoBytes(text: string): number {
  return utf8ByteLength(String(text || '').replace(/\n/g, '|'))
}

export function matchPreset(presets: RadioPreset[], radio: { freq: string; sf: string; bw: string; cr: string }): RadioPreset {
  for (const p of presets) {
    if (
      Number(p.frequency) === Number(radio.freq) &&
      Number(p.spreading_factor) === Number(radio.sf) &&
      Number(p.bandwidth) === Number(radio.bw) &&
      Number(p.coding_rate) === Number(radio.cr)
    ) return p
  }
  return { title: 'Custom' }
}

export const PRESETS_URL = 'https://api.meshcore.nz/api/v1/config'

/**
 * Read the radio presets from the app config the MeshCore app downloads. They sit at
 * `config.suggested_radio_settings.entries`, with every number as a string. Entries that
 * are not complete are left out; another shape gives no presets. Other countries use the
 * same values as the Netherlands, so that preset goes first: matchPreset takes the first match.
 */
export function parseRadioPresets(json: unknown): RadioPreset[] {
  const entries = (json as { config?: { suggested_radio_settings?: { entries?: unknown } } } | null)
    ?.config?.suggested_radio_settings?.entries
  if (!Array.isArray(entries)) return []
  const presets = entries.flatMap((e: Record<string, unknown> | null) => {
    const preset: RadioPreset = {
      title: String(e?.title ?? ''),
      frequency: Number(e?.frequency),
      spreading_factor: Number(e?.spreading_factor),
      bandwidth: Number(e?.bandwidth),
      coding_rate: Number(e?.coding_rate),
    }
    return preset.title && preset.frequency && preset.spreading_factor && preset.bandwidth && preset.coding_rate ? [preset] : []
  })
  const isNl = (p: RadioPreset) => p.title === NL_RADIO.preset.value
  return [...presets.filter(isNl), ...presets.filter(p => !isNl(p))]
}
