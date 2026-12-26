import type { FilterSettings, FilterFeatures, AdvertCache, AirMeter } from './lib/config/filterCommands'
import type { RegionSettings } from './lib/config/regionCommands'
import type { MqttSettings } from './lib/config/mqttCommands'
import type { HardwareSettings } from './lib/config/hardwareCommands'
import type { BatteryGateSettings } from './lib/config/batteryGateCommands'
import type { MeshClockSettings } from './lib/config/meshClockCommands'
import type { PowerSettings } from './lib/config/powerCommands'
import type { Radio2Settings } from './lib/config/radio2Commands'
import type { FleetStatus } from './lib/config/fleetCommands'

export interface ChannelMeta {
  channel: string
  /** 32-hex channel secret (the PSK); analyzer `secretHex`. */
  channel_hash?: string | null
  country?: string
  region?: string
  /** All countries derived from scopes (a channel can span several). */
  countries?: string[]
  /** Dutch provinces derived from scopes. */
  regions?: string[]
  scopes?: string[]
  last_seen?: string | null
  last_sender?: string
  last_message?: string
  encrypted?: boolean
  message_amount?: number
}

export interface Channel extends ChannelMeta {
  _key: string
  _hasMeta: boolean
  _localEdit: boolean
}

export type SortField = 'alpha' | 'nl_activity' | 'country' | 'region' | 'scope' | 'last_seen' | 'message_amount'
export type SortDir = 'asc' | 'desc'
export type ViewMode = 'grid' | 'list'
export type ToastType = 'ok' | 'err'

export interface ToastMsg {
  id: number
  msg: string
  type: ToastType
}

export interface FilterState {
  search: string
  region: string
  scope: string
  country: string
  onlyScoped: boolean
  minMessages: number
}

// ── Flasher ──────────────────────────────────────────────────────────────────

export interface FirmwareFile {
  type: string   // e.g. "flash-wipe" | "flash-update" | "uf2"
  name: string   // filename or absolute URL
  title: string  // display label
  file?: File     // local custom firmware selected from the browser
}

export interface FirmwareVersion {
  files: FirmwareFile[]
  notes?: string
}

export interface DeviceFirmware {
  role: string                              // e.g. "gui" | "repeater" | "roomServer"
  version: Record<string, FirmwareVersion>
  notice?: string
  icon?: string
  title?: string
  subTitle?: string
  tooltip?: string
  class?: string
  customFile?: boolean
  github?: {
    type: string
    files: Record<string, string>
  }
}

export interface FlasherDevice {
  maker: string
  class: 'ripple' | 'meshos' | 'community'
  name: string
  type: 'esp32' | 'nrf52' | 'noflash'
  tooltip?: string
  icon?: string
  erase?: string
  bootloader?: string
  firmware: DeviceFirmware[]
}

export interface FlasherRoleDef {
  icon: string
  title: string
  subTitle?: string
  tooltip?: string
  class?: string
}

export interface FlasherMakerDef {
  name: string
  repo?: string
  website?: string
}

export interface FlasherConfig {
  /** ISO time the firmware list was generated (scripts/update-firmware-list.js); absent for a list built live from GitHub. */
  generated?: string
  staticPath: string
  role: Record<string, FlasherRoleDef>
  notice: Record<string, string>
  maker: Record<string, FlasherMakerDef>
  device: FlasherDevice[]
}

export type FlasherStep =
  | 'idle'
  | 'device_selected'
  | 'role_selected'
  | 'ready'
  | 'flashing'
  | 'done'
  | 'error'

export type DeviceClass = 'ripple' | 'meshos' | 'community'
export type DeviceGroups = Partial<Record<DeviceClass, FlasherDevice[]>>

// ── USB Config ────────────────────────────────────────────────────────────────

export interface RadioSettings {
  freq: string
  bw: string
  sf: string
  cr: string
}

export interface DeviceVars {
  name: string
  repeat: boolean
  'allow.read.only': boolean
  radio: RadioSettings
  tx: number
  af: number
  rxdelay: number
  txdelay: number
  'direct.txdelay': number
  'flood.max': number
  'flood.advert.interval': number
  'advert.interval': number
  'guest.password': string
  'ro.password': string
  lat: number | string
  lon: number | string
  'int.thresh': number
  'agc.reset.interval': number
  'multi.acks': string
  'owner.info': string
  'path.hash.mode': string
  'loop.detect': string
  cad: boolean
  'flood.max.unscoped': number
  'flood.max.advert': number
  'radio.rxgain': boolean
  'adc.multiplier': number
}

export interface SerialDeviceInfo {
  version: string
  clock: string
  role: string
  pubKey: string
  prvKey: string
  password: string
  vars: DeviceVars
  varsDevice: Partial<DeviceVars>
  importPrvKey?: string
  // True when a v1.18 companion answered on its plain-text console (official CLI
  // Rescue or meshcomod). It only has the companion CLI subset, so the form hides
  // the server-only sections.
  companion?: boolean
  filter?: FilterSettings
  filterDevice?: FilterSettings
  // Optional filter features the firmware answered (soft cutoff, dry-run, rules, …),
  // so the form hides and the save skips what an older DMC build does not know.
  filterFeatures?: FilterFeatures
  // DMC region-gating settings, read eagerly on connect when the firmware answers
  // the `region` probe. region is the editable copy; regionDevice is the snapshot
  // the save diff is computed against.
  region?: RegionSettings
  regionDevice?: RegionSettings
  // True only on DMC firmware that supports duty-cycle region gating (`get dc.gate`
  // answers on/off). Gates the separate Region Gating panel.
  dcGateSupported?: boolean
  // DMC MQTT observer settings (only set when the firmware is MQTT-capable).
  // mqtt/mqttDevice are loaded lazily when the panel is opened (readMqtt).
  mqttCapable?: boolean
  mqtt?: MqttSettings
  mqttDevice?: MqttSettings
  // Base "hardware/advanced" settings (bridge / FEM gain / LR2021 side detectors),
  // read eagerly on connect. hardware is the editable copy; hardwareDevice is the
  // snapshot the save diff is computed against.
  hardware?: HardwareSettings
  hardwareDevice?: HardwareSettings
  // DMC repeater battery gate (`bat.gate`), read on connect and only set when the
  // firmware answers `get bat.gate` with on/off. batGate is the editable copy;
  // batGateDevice is the snapshot the save diff is computed against.
  batGate?: BatteryGateSettings
  batGateDevice?: BatteryGateSettings
  // The advert window's cache fill (`cache N/M` of `filter advert`), when the filter has it.
  filterAdvertCache?: AdvertCache | null
  filterAirMeter?: AirMeter | null
  // DMC repeater mesh clock sync (`clock mesh`), only set when the firmware answers
  // with a status line. meshClockDevice is the snapshot the save diff is computed against.
  meshClock?: MeshClockSettings
  meshClockDevice?: MeshClockSettings
  // radio.rxps (SX126x) and cpu.freq (ESP32); only set when the node supports one of them.
  power?: PowerSettings
  powerDevice?: PowerSettings
  // DMC repeater second preset (`radio2`), only set when the firmware answers with its settings.
  radio2?: Radio2Settings
  radio2Device?: Radio2Settings
  // DMC repeater fleet enrolment status, only set when the firmware answers `fleet status`.
  // Enrolment is sent directly by its panel, not diffed on save.
  fleet?: FleetStatus
}

export interface RadioPreset {
  title: string
  frequency?: number
  spreading_factor?: number
  bandwidth?: number
  coding_rate?: number
}

export type ConnectionState = 'disconnected' | 'connecting' | 'connected'

export const VAR_MIN_VERSION: Record<string, [number, number, number]> = {
  'owner.info':      [1, 12, 0],
  'path.hash.mode':  [1, 14, 0],
  'loop.detect':     [1, 14, 0],
  'ro.password':     [1, 19, 0],
}

// Settings only some roles have. `ro.password` is stored by every server role, but
// only the repeater (the MQTT observer reports `repeater` too) and the sensor check
// it on login; on a room server it would do nothing.
export const VAR_ROLES: Record<string, readonly string[]> = {
  'ro.password': ['repeater', 'sensor'],
}

export const DEFAULT_DEVICE_VARS: DeviceVars = {
  name: '', repeat: false, 'allow.read.only': false,
  radio: { freq: '0', bw: '0', sf: '0', cr: '0' },
  tx: 0, af: 0, rxdelay: 0, txdelay: 0, 'direct.txdelay': 0,
  'flood.max': 0, 'flood.advert.interval': 0, 'advert.interval': 0,
  'guest.password': '', 'ro.password': '', lat: 0, lon: 0, 'int.thresh': 0,
  'agc.reset.interval': 0, 'multi.acks': '0', 'owner.info': '',
  'path.hash.mode': '0', 'loop.detect': 'off',
  cad: false, 'flood.max.unscoped': 64, 'flood.max.advert': 8,
  'radio.rxgain': false, 'adc.multiplier': 0,
}
