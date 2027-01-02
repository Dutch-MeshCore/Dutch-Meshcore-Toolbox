// Canonical model + command builders/parsers for the DMC MQTT observer settings.
// Mirrors MeshCore/src/helpers/CommonCLI.cpp (dmc-observer-dev branch).
//
// All `get` replies are `> <value>`; bools are `> on`/`> off`; ints like
// `> 30 min` / `> 5 minutes (300000 ms)`; unset strings use sentinels such as
// `(unset)`, `(not set)`, `(default: …)`. `set …` replies are `OK`/`Error: …`.

export const MQTT_SLOT_COUNT = 6

/** Built-in broker presets (mirrors MeshCore/src/helpers/MQTTPresets.h,
 *  MQTT_PRESETS[] - keep in the same order the firmware declares them). */
export const MQTT_PRESETS: readonly string[] = [
  'analyzer-us', 'analyzer-eu', 'nz-analyzer', 'meshmapper', 'meshrank', 'waev',
  'meshomatic', 'cascadiamesh', 'tennmesh', 'nashmesh', 'ctmesh', 'chimesh',
  'meshat.se', 'eastidahomesh', 'coloradomesh', 'dutchmeshcore-1', 'dutchmeshcore-2',
  'meshcore-analyzer-eu', 'meshcore-ca-1', 'meshcore-ca-2', 'meshcore-fi',
  'okimesh-1', 'okimesh-2', 'inwmesh', 'bostonmesh', 'rflab', 'ipnt.uk', 'flmesh',
  'corecomms', 'meshtexas', 'mesh-chaun14', 'wcmesh', 'atvirastinklas', 'gomesh',
  'idahomesh', 'ntxmesh', 'bsmesh', 'marwoj', 'sacmesh', 'upstatemesh', 'comchan',
  'virginiamesh', 'nodakmesh', 'westmichmesh',
] as const

/** Presets that stay in "wait" until the slot has these credentials (MQTTBridge.cpp, MQTTPresets.h). */
export const PRESET_CREDENTIALS: Record<string, readonly ('username' | 'password' | 'token')[]> = {
  meshrank: ['token'],
  inwmesh: ['username', 'password'],
  'mesh-chaun14': ['password'],
}

/** MQTT per-slot packet-type filter (mirrors MeshCore/src/helpers/MQTTPacketFilter.h).
 *  The firmware stores a uint16 bitmask over MeshCore payload types 0..15. The CLI
 *  `set mqttN.filter <spec>` accepts `all`, `none`, or a CSV of type names/numbers;
 *  `get mqttN.filter` returns `all`, `none`, or an ascending CSV of numbers. We keep
 *  that canonical spec string as the model (so import/export round-trips verbatim). */
export const PACKET_TYPES: readonly { num: number; name: string }[] = [
  { num: 0, name: 'req' }, { num: 1, name: 'response' }, { num: 2, name: 'txt_msg' },
  { num: 3, name: 'ack' }, { num: 4, name: 'advert' }, { num: 5, name: 'grp_txt' },
  { num: 6, name: 'grp_data' }, { num: 7, name: 'anon_req' }, { num: 8, name: 'path' },
  { num: 9, name: 'trace' }, { num: 10, name: 'multipart' }, { num: 11, name: 'control' },
  { num: 15, name: 'raw_custom' },
] as const

export const PACKET_FILTER_ALL = 'all'
export const PACKET_FILTER_NONE = 'none'

/** Normalize a raw reply/spec to the canonical model string. Empty (or the
 *  firmware's backward-compat empty) means "all". */
export function normalizePacketFilter(spec: string): string {
  const v = (spec ?? '').trim().toLowerCase()
  if (v === '' || v === PACKET_FILTER_ALL) return PACKET_FILTER_ALL
  if (v === PACKET_FILTER_NONE) return PACKET_FILTER_NONE
  const set = parsePacketFilter(v)
  return formatPacketFilter(set)
}

/** Parse a filter spec into the set of enabled type numbers (0..15). `all`/empty
 *  yields the full set; unknown/invalid tokens are ignored. */
export function parsePacketFilter(spec: string): Set<number> {
  const v = (spec ?? '').trim().toLowerCase()
  if (v === '' || v === PACKET_FILTER_ALL) return new Set(PACKET_TYPES.map(p => p.num))
  if (v === PACKET_FILTER_NONE) return new Set()
  const out = new Set<number>()
  for (const tok of v.split(',').map(t => t.trim()).filter(Boolean)) {
    const byName = PACKET_TYPES.find(p => p.name === tok)
    if (byName) { out.add(byName.num); continue }
    const n = parseInt(tok, 10)
    if (Number.isFinite(n) && n >= 0 && n <= 15) out.add(n)
  }
  return out
}

/** Format a set of type numbers back to a canonical spec: `all`, `none`, or an
 *  ascending CSV of numbers (matching the firmware's own `get` output). */
export function formatPacketFilter(set: Set<number>): string {
  const known = PACKET_TYPES.map(p => p.num)
  if (known.every(n => set.has(n)) && set.size === known.length) return PACKET_FILTER_ALL
  if (set.size === 0) return PACKET_FILTER_NONE
  return [...set].sort((a, b) => a - b).join(',')
}

export interface MqttSlot {
  preset: string // a preset name, 'custom', or 'none'
  server: string
  port: number
  username: string
  password: string
  token: string
  topic: string
  audience: string
  filter: string // packet-type filter spec: 'all' | 'none' | CSV of type numbers
}

export interface MqttSettings {
  origin: string
  iata: string
  status: boolean // write-only: firmware can't report it (see notes); default on
  packets: boolean
  raw: boolean
  tx: 'off' | 'on' | 'advert'
  rx: boolean
  interval: number
  neighbors: boolean // builds with WITH_MQTT_NEIGHBORS (PSRAM, and some ESP32-S3 boards without)
  neighborsInterval: number // hours, 12-336
  neighborsSupported: boolean // false when firmware rejects get mqtt.neighbors
  radioWatchdog: number // minutes, 0-120 (0 = disabled)
  ntp: string
  owner: string
  email: string
  slots: MqttSlot[]
  alert: boolean
  alertPsk: string
  alertHashtag: string
  alertRegion: string
  alertWifi: number
  alertMqtt: number
  alertInterval: number
  snmp: boolean
  snmpCommunity: string
  // WiFi + time (esp32 observer firmware - the transport the MQTT bridge runs on)
  wifiSsid: string
  wifiPassword: string
  wifiPowersave: 'none' | 'min' | 'max'
  wifiIpv6: boolean // IPv6-first MQTT with IPv4 fallback; no reboot needed
  wifiIpv6Supported: boolean // false when firmware rejects get wifi.ipv6
  timezone: string
  timezoneOffset: number
}

export function defaultMqttSlot(): MqttSlot {
  return { preset: 'none', server: '', port: 0, username: '', password: '', token: '', topic: '', audience: '', filter: PACKET_FILTER_ALL }
}

export function defaultMqttSettings(): MqttSettings {
  return {
    origin: '', iata: '', status: true, packets: true, raw: false, tx: 'advert', rx: true,
    interval: 5, neighbors: false, neighborsInterval: 24, neighborsSupported: false,
    radioWatchdog: 5, ntp: '', owner: '', email: '',
    slots: Array.from({ length: MQTT_SLOT_COUNT }, defaultMqttSlot),
    alert: false, alertPsk: '', alertHashtag: '', alertRegion: '',
    alertWifi: 30, alertMqtt: 240, alertInterval: 60,
    snmp: false, snmpCommunity: 'public',
    wifiSsid: '', wifiPassword: '', wifiPowersave: 'none', wifiIpv6: true, wifiIpv6Supported: false,
    timezone: '', timezoneOffset: 0,
  }
}

export function cloneMqttSettings(s: MqttSettings): MqttSettings {
  return { ...s, slots: s.slots.map(sl => ({ ...sl })) }
}

/** Overlay an imported (possibly old or partial) mqtt object onto current defaults
 *  so fields missing from an older backup don't become `undefined` (which would
 *  otherwise emit `set … undefined`). `neighborsSupported` and `wifiIpv6Supported`
 *  are live device capabilities, so they always come from the connected device,
 *  never the file. */
export function sanitizeImportedMqtt(
  raw: unknown, liveNeighborsSupported: boolean, liveIpv6Supported = false,
): MqttSettings {
  const base = defaultMqttSettings()
  const r = (raw ?? {}) as Record<string, unknown>
  const out = base as unknown as Record<string, unknown>
  const scalarKeys: (keyof MqttSettings)[] = [
    'origin', 'iata', 'status', 'packets', 'raw', 'tx', 'rx', 'interval', 'neighbors',
    'neighborsInterval', 'radioWatchdog', 'ntp', 'owner', 'email', 'alert', 'alertPsk',
    'alertHashtag', 'alertRegion', 'alertWifi', 'alertMqtt', 'alertInterval', 'snmp',
    'snmpCommunity', 'wifiSsid', 'wifiPassword', 'wifiPowersave', 'wifiIpv6', 'timezone',
    'timezoneOffset',
  ]
  for (const k of scalarKeys) {
    const v = r[k as string]
    if (v !== undefined && v !== null && typeof v === typeof out[k as string]) {
      out[k as string] = v
    }
  }
  const rawSlots = Array.isArray(r.slots) ? (r.slots as unknown[]) : []
  base.slots = Array.from({ length: MQTT_SLOT_COUNT }, (_, i) => {
    const ds = defaultMqttSlot()
    const rs = (rawSlots[i] ?? {}) as Partial<MqttSlot>
    return {
      preset: typeof rs.preset === 'string' ? rs.preset : ds.preset,
      server: typeof rs.server === 'string' ? rs.server : ds.server,
      port: typeof rs.port === 'number' ? rs.port : ds.port,
      username: typeof rs.username === 'string' ? rs.username : ds.username,
      password: typeof rs.password === 'string' ? rs.password : ds.password,
      token: typeof rs.token === 'string' ? rs.token : ds.token,
      topic: typeof rs.topic === 'string' ? rs.topic : ds.topic,
      audience: typeof rs.audience === 'string' ? rs.audience : ds.audience,
      filter: typeof rs.filter === 'string' ? normalizePacketFilter(rs.filter) : ds.filter,
    }
  })
  base.neighborsSupported = liveNeighborsSupported
  base.wifiIpv6Supported = liveIpv6Supported
  return base
}

/** Strip the firmware's leading "> " prompt from a get reply. */
export function stripReply(reply: string): string {
  return reply.replace(/^>\s?/, '').trim()
}

/** True for the `get mqtt.config.valid` reply on observer firmware. */
export function isMqttSupportedReply(reply: string): boolean {
  const v = stripReply(reply).toLowerCase()
  return v === 'valid' || v === 'invalid'
}

// ─── Read path ──────────────────────────────────────────────────────────────

const SENTINEL = /^\((unset|not set|default:)/i

function parseStr(reply: string): string {
  const v = stripReply(reply)
  return SENTINEL.test(v) ? '' : v
}
function parseBool(reply: string): boolean {
  return stripReply(reply).toLowerCase() === 'on'
}
function parseFirstInt(reply: string): number {
  const m = stripReply(reply).match(/-?\d+/)
  return m ? parseInt(m[0], 10) : 0
}
function parseTx(reply: string): 'off' | 'on' | 'advert' {
  const v = stripReply(reply).toLowerCase()
  return v === 'advert' ? 'advert' : v === 'on' ? 'on' : 'off'
}
function parsePowersave(reply: string): 'none' | 'min' | 'max' {
  const v = stripReply(reply).toLowerCase()
  return v === 'max' ? 'max' : v === 'min' ? 'min' : 'none'
}

/** Every `get` key needed to populate the editable model (mqtt.status excluded). */
export function mqttGetCommands(): string[] {
  const cmds = [
    'mqtt.origin', 'mqtt.iata', 'mqtt.packets', 'mqtt.raw', 'mqtt.tx', 'mqtt.rx',
    'mqtt.interval', 'mqtt.neighbors', 'mqtt.neighbors.interval', 'radio.watchdog',
    'mqtt.ntp', 'mqtt.owner', 'mqtt.email',
    'alert', 'alert.psk', 'alert.hashtag', 'alert.region', 'alert.wifi', 'alert.mqtt', 'alert.interval',
    'snmp', 'snmp.community',
    'wifi.ssid', 'wifi.pwd', 'wifi.powersave', 'wifi.ipv6', 'timezone', 'timezone.offset',
  ]
  for (let n = 1; n <= MQTT_SLOT_COUNT; n++) {
    cmds.push(
      `mqtt${n}.preset`, `mqtt${n}.server`, `mqtt${n}.port`, `mqtt${n}.username`,
      `mqtt${n}.password`, `mqtt${n}.token`, `mqtt${n}.topic`, `mqtt${n}.audience`,
      `mqtt${n}.filter`,
    )
  }
  return cmds
}

/** Build an MqttSettings from a map of get-command -> raw reply. */
export function assembleMqttSettings(r: Record<string, string>): MqttSettings {
  const s = defaultMqttSettings()
  const g = (k: string) => r[k] ?? ''
  // mqtt.status intentionally not read (get returns a report, not the flag).
  s.origin = parseStr(g('mqtt.origin'))
  s.iata = parseStr(g('mqtt.iata'))
  s.packets = parseBool(g('mqtt.packets'))
  s.raw = parseBool(g('mqtt.raw'))
  s.tx = parseTx(g('mqtt.tx'))
  s.rx = parseBool(g('mqtt.rx'))
  s.interval = parseFirstInt(g('mqtt.interval')) || s.interval
  // Since v1.18.0.1 the default is `auto`: `> auto (active)` / `> auto (inactive)`. Read it
  // as whether it publishes now; only a change is written back, so auto stays auto. Any
  // other reply means the firmware has no neighbour publishing - hide the control.
  const neighborsReply = stripReply(g('mqtt.neighbors')).toLowerCase()
  s.neighborsSupported = /^(on|off|auto( \(.*\))?)$/.test(neighborsReply)
  s.neighbors = neighborsReply === 'on' || neighborsReply === 'auto (active)'
  s.neighborsInterval = parseFirstInt(g('mqtt.neighbors.interval')) || s.neighborsInterval
  s.radioWatchdog = parseFirstInt(g('radio.watchdog'))
  s.ntp = parseStr(g('mqtt.ntp'))
  s.owner = parseStr(g('mqtt.owner'))
  s.email = parseStr(g('mqtt.email'))
  s.alert = parseBool(g('alert'))
  s.alertPsk = parseStr(g('alert.psk'))
  s.alertHashtag = parseStr(g('alert.hashtag'))
  s.alertRegion = parseStr(g('alert.region'))
  s.alertWifi = parseFirstInt(g('alert.wifi'))
  s.alertMqtt = parseFirstInt(g('alert.mqtt'))
  s.alertInterval = parseFirstInt(g('alert.interval')) || s.alertInterval
  s.snmp = parseBool(g('snmp'))
  s.snmpCommunity = parseStr(g('snmp.community')) || s.snmpCommunity
  s.wifiSsid = parseStr(g('wifi.ssid'))
  s.wifiPassword = parseStr(g('wifi.pwd'))
  s.wifiPowersave = parsePowersave(g('wifi.powersave'))
  // wifi.ipv6 is newer observer firmware only; anything but on/off means the
  // command is unknown - hide the control and never emit the set.
  const ipv6Reply = stripReply(g('wifi.ipv6')).toLowerCase()
  s.wifiIpv6Supported = ipv6Reply === 'on' || ipv6Reply === 'off'
  s.wifiIpv6 = s.wifiIpv6Supported ? ipv6Reply === 'on' : true
  s.timezone = parseStr(g('timezone'))
  s.timezoneOffset = parseFirstInt(g('timezone.offset'))
  for (let i = 0; i < MQTT_SLOT_COUNT; i++) {
    const n = i + 1
    const sl = s.slots[i]
    sl.preset = parseStr(g(`mqtt${n}.preset`)) || 'none'
    sl.server = parseStr(g(`mqtt${n}.server`))
    sl.port = parseFirstInt(g(`mqtt${n}.port`))
    sl.username = parseStr(g(`mqtt${n}.username`))
    sl.password = parseStr(g(`mqtt${n}.password`))
    sl.token = parseStr(g(`mqtt${n}.token`))
    sl.topic = parseStr(g(`mqtt${n}.topic`))
    sl.audience = parseStr(g(`mqtt${n}.audience`))
    sl.filter = normalizePacketFilter(stripReply(g(`mqtt${n}.filter`)))
  }
  return s
}

// ─── Write path ─────────────────────────────────────────────────────────────

/** Minimal ordered list of `set …` commands to turn `base` into `next`.
 *  needsReboot is true iff an SNMP field changed (firmware needs a restart). */
export function buildMqttCommands(
  next: MqttSettings, base: MqttSettings,
): { cmds: string[]; needsReboot: boolean } {
  const cmds: string[] = []
  const onoff = (b: boolean) => (b ? 'on' : 'off')
  let needsReboot = false

  // Bridge globals
  if (next.origin !== base.origin) cmds.push(next.origin ? `set mqtt.origin ${next.origin}` : 'set mqtt.origin')
  if (next.iata !== base.iata && next.iata) cmds.push(`set mqtt.iata ${next.iata}`)
  if (next.status !== base.status) cmds.push(`set mqtt.status ${onoff(next.status)}`)
  if (next.packets !== base.packets) cmds.push(`set mqtt.packets ${onoff(next.packets)}`)
  if (next.raw !== base.raw) cmds.push(`set mqtt.raw ${onoff(next.raw)}`)
  if (next.tx !== base.tx) cmds.push(`set mqtt.tx ${next.tx}`)
  if (next.rx !== base.rx) cmds.push(`set mqtt.rx ${onoff(next.rx)}`)
  if (next.interval !== base.interval) cmds.push(`set mqtt.interval ${next.interval}`)
  // Neighbor scoping is PSRAM-only - only emit when the firmware reported support.
  if (next.neighborsSupported) {
    if (next.neighbors !== base.neighbors) cmds.push(`set mqtt.neighbors ${onoff(next.neighbors)}`)
    if (next.neighborsInterval !== base.neighborsInterval) cmds.push(`set mqtt.neighbors.interval ${next.neighborsInterval}`)
  }
  if (next.radioWatchdog !== base.radioWatchdog) cmds.push(`set radio.watchdog ${next.radioWatchdog}`)
  if (next.ntp !== base.ntp) cmds.push(next.ntp ? `set mqtt.ntp ${next.ntp}` : 'set mqtt.ntp none')
  if (next.owner !== base.owner && next.owner) cmds.push(`set mqtt.owner ${next.owner}`)
  if (next.email !== base.email && next.email) cmds.push(`set mqtt.email ${next.email}`)

  // WiFi + time. SSID/password changes only savePrefs on-device, so a reboot is
  // needed to reconnect to the new network.
  if (next.wifiSsid !== base.wifiSsid && next.wifiSsid) { cmds.push(`set wifi.ssid ${next.wifiSsid}`); needsReboot = true }
  if (next.wifiPassword !== base.wifiPassword && next.wifiPassword) { cmds.push(`set wifi.pwd ${next.wifiPassword}`); needsReboot = true }
  if (next.wifiPowersave !== base.wifiPowersave) cmds.push(`set wifi.powersave ${next.wifiPowersave}`)
  // IPv6 applies on the next MQTT connect - no reboot. Only on firmware that knows it.
  if (next.wifiIpv6Supported && next.wifiIpv6 !== base.wifiIpv6) cmds.push(`set wifi.ipv6 ${onoff(next.wifiIpv6)}`)
  if (next.timezone !== base.timezone && next.timezone) cmds.push(`set timezone ${next.timezone}`)
  if (next.timezoneOffset !== base.timezoneOffset) cmds.push(`set timezone.offset ${next.timezoneOffset}`)

  // Slots - preset first so the slot type is in place before custom fields
  for (let i = 0; i < MQTT_SLOT_COUNT; i++) {
    const n = i + 1, a = next.slots[i], b = base.slots[i]
    if (a.preset !== b.preset) cmds.push(`set mqtt${n}.preset ${a.preset}`)
    if (a.preset === 'custom') {
      if (a.server !== b.server && a.server) cmds.push(`set mqtt${n}.server ${a.server}`)
      if (a.port !== b.port && a.port) cmds.push(`set mqtt${n}.port ${a.port}`)
      if (a.username !== b.username && a.username) cmds.push(`set mqtt${n}.username ${a.username}`)
      if (a.password !== b.password && a.password) cmds.push(`set mqtt${n}.password ${a.password}`)
      if (a.token !== b.token && a.token) cmds.push(`set mqtt${n}.token ${a.token}`)
      if (a.topic !== b.topic && a.topic) cmds.push(`set mqtt${n}.topic ${a.topic}`)
      if (a.audience !== b.audience && a.audience) cmds.push(`set mqtt${n}.audience ${a.audience}`)
    }
    for (const key of PRESET_CREDENTIALS[a.preset] ?? []) {
      if (a[key] !== b[key] && a[key]) cmds.push(`set mqtt${n}.${key} ${a[key]}`)
    }
    // Packet-type filter applies to any active slot (preset or custom).
    if (a.preset !== 'none' && a.filter !== b.filter) {
      cmds.push(`set mqtt${n}.filter ${a.filter || PACKET_FILTER_ALL}`)
    }
  }

  // Alerts - configure sub-settings, then flip the master toggle last
  if (next.alertPsk !== base.alertPsk) cmds.push(next.alertPsk ? `set alert.psk ${next.alertPsk}` : 'set alert.psk')
  if (next.alertHashtag !== base.alertHashtag) cmds.push(next.alertHashtag ? `set alert.hashtag ${next.alertHashtag}` : 'set alert.hashtag')
  if (next.alertRegion !== base.alertRegion) cmds.push(next.alertRegion ? `set alert.region ${next.alertRegion}` : 'set alert.region')
  if (next.alertWifi !== base.alertWifi) cmds.push(`set alert.wifi ${next.alertWifi}`)
  if (next.alertMqtt !== base.alertMqtt) cmds.push(`set alert.mqtt ${next.alertMqtt}`)
  if (next.alertInterval !== base.alertInterval) cmds.push(`set alert.interval ${next.alertInterval}`)
  if (next.alert !== base.alert) cmds.push(`set alert ${onoff(next.alert)}`)

  // SNMP - reboot required
  if (next.snmp !== base.snmp) { cmds.push(`set snmp ${onoff(next.snmp)}`); needsReboot = true }
  if (next.snmpCommunity !== base.snmpCommunity && next.snmpCommunity) {
    cmds.push(`set snmp.community ${next.snmpCommunity}`); needsReboot = true
  }

  return { cmds, needsReboot }
}
