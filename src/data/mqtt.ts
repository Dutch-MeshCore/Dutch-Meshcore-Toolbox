import type { Sourced } from './source'
import { MQTT_PRESETS, PRESET_CREDENTIALS } from '../lib/config/mqttCommands'

// The DMC firmware release whose preset table and docs the broker facts were read from.
const FIRMWARE_PRESETS = 'Dutch-MeshCore/MeshCore dmc-repeater-mqtt-v1.18.0.1 src/helpers/MQTTPresets.h'
const FIRMWARE_DOCS = 'Dutch-MeshCore/MeshCore dmc-repeater-mqtt-v1.18.0.1 MQTT_IMPLEMENTATION.md'
const CHECKED = '2026-12-01'

export interface MqttCollector extends Sourced {
  /** Firmware preset name (`set mqttN.preset <preset>`). */
  preset: string
  /** Broker name in a generated MCtoMQTT config. */
  mctomqttId: string
  label: string
  host: string
  port: number
  /** Full broker URL for a custom slot. */
  url: string
  audience: string
}

const collector = (n: 1 | 2): MqttCollector => ({
  preset: `dutchmeshcore-${n}`,
  mctomqttId: `dutch-meshcore-${n}`,
  label: `dutchmeshcore.nl (${n})`,
  host: `collector${n}.dutchmeshcore.nl`,
  port: 443,
  url: `wss://collector${n}.dutchmeshcore.nl:443/mqtt`,
  audience: `collector${n}.dutchmeshcore.nl`,
  source: FIRMWARE_PRESETS,
  lastChecked: CHECKED,
})

/** The DutchMeshCore MQTT collectors. Auth is a JWT signed with the node's Ed25519 key, over TLS. */
export const MQTT_COLLECTORS: readonly MqttCollector[] = [collector(1), collector(2)]

export const MQTT_TOPIC_FORMAT = {
  value: 'meshcore/{iata}/{device}/{type}',
  source: FIRMWARE_DOCS,
  lastChecked: CHECKED,
} as const

// ─── The meshcore-analyzer.eu broker (firmware default for slot 3) ───────────

/** MQTTPresets.h: `meshcore-analyzer-eu`, wss://mqtt.meshcore-analyzer.eu:443, JWT with that host as audience. */
export const MQTT_ANALYZER = {
  preset: 'meshcore-analyzer-eu',
  label: 'meshcore-analyzer.eu',
  host: 'mqtt.meshcore-analyzer.eu',
  port: 443,
  audience: 'mqtt.meshcore-analyzer.eu',
  source: FIRMWARE_PRESETS,
  lastChecked: '2026-12-02',
} as const

// ─── Brokers of the MCtoMQTT config generator ────────────────────────────────

/** A broker in a generated MCtoMQTT config: WebSockets over TLS, a JWT signed with the node's key. */
export interface McToMqttBroker extends Sourced {
  id: string
  label: string
  server: string
  port: number
  transport: 'websockets'
  retain: boolean
  auth: 'token'
  audience: string
}

/** The two DMC collectors and meshcore-analyzer.eu, the brokers the DMC firmware publishes to by default. */
export const MCTOMQTT_BROKERS: readonly McToMqttBroker[] = [
  ...MQTT_COLLECTORS.map((c): McToMqttBroker => ({
    id: c.mctomqttId, label: c.label, server: c.host, port: c.port, transport: 'websockets', retain: true,
    auth: 'token', audience: c.audience, source: c.source, lastChecked: c.lastChecked,
  })),
  {
    // Same shape as the collectors. The firmware URL has no path, and MCtoMQTT's own presets set none for such a broker.
    id: MQTT_ANALYZER.preset, label: MQTT_ANALYZER.label, server: MQTT_ANALYZER.host, port: MQTT_ANALYZER.port, transport: 'websockets', retain: true,
    auth: 'token', audience: MQTT_ANALYZER.audience, source: MQTT_ANALYZER.source, lastChecked: MQTT_ANALYZER.lastChecked,
  },
]

/** One-line summary of how to reach a broker, for example ":443 WSS · TLS · token". */
export function brokerBadge(b: McToMqttBroker): string {
  return `:${b.port} WSS · TLS · ${b.auth}`
}

// ─── Firmware presets offered by the MQTT CLI page ───────────────────────────

export interface MqttCliPreset extends Sourced {
  /** Firmware preset name, or `none` / `custom`. */
  id: string
  label: string
  /**
   * The auth badge: `jwt` for the DMC destinations, `token` / `pass` when the slot needs a
   * token or login from the user (PRESET_CREDENTIALS). Unset for the other firmware presets:
   * the toolbox says nothing about those brokers.
   */
  auth?: 'none' | 'jwt' | 'token' | 'pass'
  /** Credentials the slot needs before the preset connects (`set mqttN.<key> <value>`). */
  credentials: readonly ('username' | 'password' | 'token')[]
  /** Publishes under meshcore/{iata}/...; a token preset fills {token} in its topic instead. */
  needsIata: boolean
}

const OWN_LABELS: Record<string, string> = {
  none: 'None (disabled)',
  'dutchmeshcore-1': 'DutchMeshCore 1',
  'dutchmeshcore-2': 'DutchMeshCore 2',
  [MQTT_ANALYZER.preset]: MQTT_ANALYZER.label,
  custom: 'Custom',
}
const OWN_JWT = new Set(['dutchmeshcore-1', 'dutchmeshcore-2', MQTT_ANALYZER.preset])

function cliPreset(id: string): MqttCliPreset {
  const credentials = PRESET_CREDENTIALS[id] ?? []
  const auth = id === 'none' ? 'none'
    : OWN_JWT.has(id) ? 'jwt'
    : credentials.includes('token') ? 'token'
    : credentials.length > 0 ? 'pass'
    : undefined
  return {
    id, label: OWN_LABELS[id] ?? id, auth, credentials,
    needsIata: id !== 'none' && !credentials.includes('token'),
    source: FIRMWARE_PRESETS, lastChecked: CHECKED,
  }
}

/** Every firmware preset, in firmware order, between `none` and `custom` (MQTT_PRESETS mirrors MQTTPresets.h). */
export const MQTT_CLI_PRESETS: readonly MqttCliPreset[] = ['none', ...MQTT_PRESETS, 'custom'].map(cliPreset)

/** What the firmware has in slots 1-6 before anything is set (MQTTDefaults.h). */
export const FIRMWARE_DEFAULT_SLOTS: readonly string[] =
  ['dutchmeshcore-1', 'dutchmeshcore-2', MQTT_ANALYZER.preset, 'none', 'none', 'none']
