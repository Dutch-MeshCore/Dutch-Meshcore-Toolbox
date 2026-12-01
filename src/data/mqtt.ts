import type { Sourced } from './source'

// The DMC firmware release whose preset table and docs the broker facts were read from.
const FIRMWARE_PRESETS = 'Dutch-MeshCore/MeshCore dmc-repeater-mqtt-v1.18.0.1 src/helpers/MQTTPresets.h'
const FIRMWARE_DOCS = 'Dutch-MeshCore/MeshCore dmc-repeater-mqtt-v1.18.0.1 MQTT_IMPLEMENTATION.md'
const MCTOMQTT_PRESETS = 'https://github.com/Cisien/meshcoretomqtt/tree/main/presets'
/** Not in a public primary source: carried over as the page had it. */
const TOOLBOX_ONLY = 'Dutch-Meshcore-Toolbox src/pages/MctoMqttPage.tsx (no public primary source found)'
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

// ─── Brokers of the MCtoMQTT config generator ────────────────────────────────

interface McToMqttBase extends Sourced {
  id: string
  label: string
  server: string
  port: number
  transport: 'websockets' | 'tcp'
  retain: boolean
  /**
   * How the broker relates to the DutchMeshCore feed. `source`: a DMC collector. `receiver`:
   * already gets a full copy, so publishing there too would duplicate every packet.
   * `pending`: may be connected in the future.
   */
  dmc?: 'source' | 'receiver' | 'pending'
}

export type McToMqttBroker = McToMqttBase & (
  | { auth: 'token'; audience: string }
  | { auth: 'password'; username: string; password: string }
  | { auth: 'none' }
)

export const MCTOMQTT_BROKERS: readonly McToMqttBroker[] = [
  ...MQTT_COLLECTORS.map((c): McToMqttBroker => ({
    id: c.mctomqttId, label: c.label, server: c.host, port: c.port, transport: 'websockets', retain: true,
    auth: 'token', audience: c.audience, dmc: 'source', source: c.source, lastChecked: c.lastChecked,
  })),
  {
    id: 'letsmesh-eu', label: 'LetsMesh.net (EU)', server: 'mqtt-eu-v1.letsmesh.net', port: 443, transport: 'websockets', retain: true,
    auth: 'token', audience: 'mqtt-eu-v1.letsmesh.net', source: `${MCTOMQTT_PRESETS}/letsmesh.toml`, lastChecked: CHECKED,
  },
  {
    id: 'letsmesh-us', label: 'LetsMesh.net (US)', server: 'mqtt-us-v1.letsmesh.net', port: 443, transport: 'websockets', retain: true,
    auth: 'token', audience: 'mqtt-us-v1.letsmesh.net', source: `${MCTOMQTT_PRESETS}/letsmesh.toml`, lastChecked: CHECKED,
  },
  {
    id: 'meshmapper', label: 'MeshMapper', server: 'mqtt.meshmapper.net', port: 443, transport: 'websockets', retain: true,
    auth: 'token', audience: 'mqtt.meshmapper.net', source: `${MCTOMQTT_PRESETS}/meshmapper.toml`, lastChecked: CHECKED,
  },
  {
    // The MCtoMQTT preset has mqtt-a / mqtt-b.waev.app, the firmware preset mqtt.waev.app (which answers).
    id: 'waev', label: 'WAEV', server: 'mqtt.waev.app', port: 443, transport: 'websockets', retain: true,
    auth: 'token', audience: 'mqtt.waev.app', source: FIRMWARE_PRESETS, lastChecked: CHECKED,
  },
  {
    id: 'meshrank', label: 'MeshRank', server: 'meshrank.net', port: 8883, transport: 'tcp', retain: false,
    auth: 'none', dmc: 'pending', source: `${MCTOMQTT_PRESETS}/meshrank.toml`, lastChecked: CHECKED,
  },
  {
    id: 'meshat-se', label: 'MeshAt.se', server: 'meshcore-mqtt.meshat.se', port: 443, transport: 'websockets', retain: true,
    auth: 'token', audience: 'meshcore-mqtt.meshat.se', source: `${MCTOMQTT_PRESETS}/meshat-se.toml`, lastChecked: CHECKED,
  },
  {
    id: 'meshwiki', label: 'MeshWiki.nl', server: 'mqtt.mwiki.nl', port: 8883, transport: 'tcp', retain: true,
    auth: 'password', username: 'observer', password: '86w7bW9NJxuPcErp2Y5NCQ==', dmc: 'receiver', source: TOOLBOX_ONLY, lastChecked: CHECKED,
  },
]

/** One-line summary of how to reach a broker, for example ":443 WSS · TLS · token". */
export function brokerBadge(b: McToMqttBroker): string {
  return `:${b.port} ${b.transport === 'websockets' ? 'WSS' : 'TCP'} · TLS · ${b.auth === 'none' ? 'no auth' : b.auth}`
}

// ─── Firmware presets offered by the MQTT CLI page ───────────────────────────

export interface MqttCliPreset extends Sourced {
  /** Firmware preset name, or `none` / `custom`. */
  id: string
  label: string
  /** What the page must ask for: `token` needs a broker token, `pass` has fixed credentials in firmware. */
  auth: 'none' | 'jwt' | 'token' | 'pass'
  /** Publishes under meshcore/{iata}/...; a custom slot does too, unless it has its own topic template. */
  needsIata: boolean
  region: string
}

const cli = (id: string, label: string, auth: MqttCliPreset['auth'], region: string): MqttCliPreset =>
  ({ id, label, auth, needsIata: auth === 'jwt' || auth === 'pass' || id === 'custom', region, source: FIRMWARE_PRESETS, lastChecked: CHECKED })

/** A selection of the firmware presets (the full list is MQTT_PRESETS in src/lib/config/mqttCommands.ts). */
export const MQTT_CLI_PRESETS: readonly MqttCliPreset[] = [
  cli('none', 'None (disabled)', 'none', ''),
  cli('dutchmeshcore-1', 'DutchMeshCore 1', 'jwt', 'NL'),
  cli('dutchmeshcore-2', 'DutchMeshCore 2', 'jwt', 'NL'),
  cli('meshcore-analyzer-eu', 'MeshCore Analyzer EU', 'jwt', 'EU'),
  cli('analyzer-us', 'Analyzer US (LetsMesh)', 'jwt', 'US'),
  cli('analyzer-eu', 'Analyzer EU (LetsMesh)', 'jwt', 'EU'),
  cli('meshmapper', 'MeshMapper', 'jwt', 'Global'),
  cli('meshrank', 'MeshRank', 'token', 'Global'),
  cli('waev', 'WAEV', 'jwt', 'AU'),
  cli('meshomatic', 'MeshOmatic (US East)', 'jwt', 'US'),
  cli('cascadiamesh', 'CascadiaMesh', 'jwt', 'US'),
  cli('tennmesh', 'TennMesh', 'pass', 'US'),
  cli('nashmesh', 'NashMe.sh', 'pass', 'US'),
  cli('chimesh', 'ChiMesh', 'jwt', 'US'),
  cli('meshat.se', 'Meshat.se', 'jwt', 'SE'),
  cli('custom', 'Custom', 'none', ''),
]

/** What the firmware has in slots 1-6 before anything is set (MQTTDefaults.h). */
export const FIRMWARE_DEFAULT_SLOTS: readonly string[] =
  ['dutchmeshcore-1', 'dutchmeshcore-2', 'meshcore-analyzer-eu', 'none', 'none', 'none']
