import { describe, it, expect } from 'vitest'
import { MQTT_PRESETS } from '../lib/config/mqttCommands'
import { MCTOMQTT_BROKERS, MQTT_CLI_PRESETS } from '../data/mqtt'

// The toolbox describes three MQTT destinations: the two DutchMeshCore collectors and the
// meshcore-analyzer.eu broker. The other firmware presets stay selectable where a dropdown mirrors
// the firmware list (MQTT_PRESETS), but no page, guide or text says anything about them.
const OWN = ['dutchmeshcore-1', 'dutchmeshcore-2', 'meshcore-analyzer-eu']

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Preset names of the firmware other than our three, as whole words. */
const OTHER_PRESETS = MQTT_PRESETS.filter(p => !OWN.includes(p))
  .map(p => [p, new RegExp(`(?<![\\w.-])${escape(p)}(?![\\w-])`, 'i')] as const)

/** Hosts, brand names and credentials of other brokers the toolbox used to list. */
const OTHER_BROKER_TEXT = [
  'letsmesh', 'meshmapper', 'waev', 'meshrank', 'meshat', 'mwiki.nl', 'cornmeister',
  'inwmesh', 'chaun14', 'nashme', '86w7bW9NJxuPcErp2Y5NCQ',
].map(s => [s, new RegExp(escape(s), 'i')] as const)

const files = {
  ...import.meta.glob('../data/mqtt.ts', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob('../pages/*.tsx', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob('../lib/cli/*.ts', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob('../lib/siteSearch.ts', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob('../i18n.ts', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob('../shell/nav.toolbox.json', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob('../components/config/{panelHelpContent.ts,MqttSettingsForm.tsx}', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob('../components/flasher/firmwareHelpContent.ts', { query: '?raw', import: 'default', eager: true }),
} as Record<string, string>

// Past changelog entries are history; connected projects are sites that receive DMC data, not brokers.
const HISTORY_OR_PROJECTS = ['../pages/ChangelogPage.tsx', '../pages/ConnectedProjectsPage.tsx']
const scanned = Object.entries(files).filter(([path]) => !HISTORY_OR_PROJECTS.includes(path))

describe('the toolbox describes only the DMC collectors and meshcore-analyzer.eu', () => {
  it('scans the MQTT pages, guides, data and texts', () => {
    const paths = scanned.map(([p]) => p)
    for (const p of ['../data/mqtt.ts', '../pages/MctoMqttPage.tsx', '../pages/MqttCliPage.tsx', '../pages/GettingStartedPage.tsx',
      '../pages/HomePage.tsx', '../i18n.ts', '../lib/cli/firmwareRegistry.ts', '../lib/cli/descriptions.nl.ts', '../lib/cli/descriptions.de.ts']) {
      expect(paths).toContain(p)
    }
  })

  it.each(scanned)('%s names no other broker', (_path, text) => {
    const found = [...OTHER_PRESETS, ...OTHER_BROKER_TEXT].filter(([, re]) => re.test(text)).map(([name]) => name)
    expect(found).toEqual([])
  })

  it('offers only the three destinations in the MCtoMQTT config generator', () => {
    expect(MCTOMQTT_BROKERS.map(b => b.server)).toEqual([
      'collector1.dutchmeshcore.nl', 'collector2.dutchmeshcore.nl', 'mqtt.meshcore-analyzer.eu',
    ])
  })

  it('still offers every firmware preset in the MQTT CLI picker, in firmware order', () => {
    expect(MQTT_CLI_PRESETS.map(p => p.id)).toEqual(['none', ...MQTT_PRESETS, 'custom'])
  })
})
