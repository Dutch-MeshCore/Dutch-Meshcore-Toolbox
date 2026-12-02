import { describe, expect, it } from 'vitest'
import { FIRMWARE } from '../data/firmware'
import { NL_RADIO, NL_RADIO_LIMBURG } from '../data/radio'
import { COMMUNITY_LINKS, LINKS, REFERENCE_LINKS } from '../data/links'
import { HOME_ANALYZERS, PROJECTS } from '../data/projects'
import { MCTOMQTT_BROKERS, MQTT_ANALYZER, MQTT_CLI_PRESETS, MQTT_COLLECTORS, MQTT_TOPIC_FORMAT, brokerBadge } from '../data/mqtt'
import { MQTT_PRESETS } from '../lib/config/mqttCommands'
import { compareVersionsDesc, sortVersionsDesc } from '../utils/flasherUtils'
import type { FlasherConfig } from '../types'

const raw = import.meta.glob('../../public/{community,dmc}-firmware.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const list = (name: string): FlasherConfig => JSON.parse(raw[`../../public/${name}-firmware.json`])
const community = list('community')
const dmc = list('dmc')

/** Versions a maker group offers, without the " – App update" part, dev builds left out. */
const stableVersions = (cfg: FlasherConfig, maker: string): string[] => [...new Set(
  cfg.device.filter(d => d.maker === maker)
    .flatMap(d => d.firmware.flatMap(f => Object.keys(f.version)))
    .map(label => label.split(' ')[0].replace(/^v/, '')),
)].filter(v => !v.includes('-'))

describe('firmware facts against the firmware lists', () => {
  const official = stableVersions(community, 'meshcore_dev')

  it('recommends a version the official list offers', () => {
    expect(official).toContain(FIRMWARE.recommended.value)
  })

  it.each(['dutchmeshcore_repeater', 'dutchmeshcore', 'dutchmeshcore_packetlog'])(
    'recommends a version the DMC list offers (%s)', maker => {
      // DMC releases add a fourth part to the official version: 1.18.0 → 1.18.0.1.
      const offered = stableVersions(dmc, maker)
      expect(offered.some(v => v === FIRMWARE.recommended.value || v.startsWith(`${FIRMWARE.recommended.value}.`))).toBe(true)
    })

  it('does not recommend a version below the minimum', () => {
    expect(compareVersionsDesc(FIRMWARE.recommended.value, FIRMWARE.minimum.value)).toBeLessThanOrEqual(0)
  })

  it('was reviewed against the newest official release in the list', () => {
    // Fails when upstream releases something newer: review FIRMWARE.recommended, then move
    // FIRMWARE.reviewedUpTo up (see src/data/firmware.ts).
    expect(compareVersionsDesc(FIRMWARE.reviewedUpTo.value, sortVersionsDesc(official)[0])).toBeLessThanOrEqual(0)
  })
})

describe('published data', () => {
  const sample = JSON.parse((import.meta.glob('../../public/data/channels-sample.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)['../../public/data/channels-sample.json']) as Record<string, unknown>[]

  it('has no names or messages of real people in the channel sample', () => {
    expect(sample.length).toBeGreaterThan(5)
    for (const c of sample) expect([c.last_sender, c.last_message], String(c.channel)).toEqual(['', ''])
  })
})

describe('home page', () => {
  const home = (import.meta.glob('../pages/HomePage.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)['../pages/HomePage.tsx']
  const projects = (import.meta.glob('../pages/ConnectedProjectsPage.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)['../pages/ConnectedProjectsPage.tsx']

  it('names the Limburg settings and offers no second connection to a default broker', () => {
    expect(home).toContain('NL_RADIO_LIMBURG')
    expect(home).not.toMatch(/useAsBroker|prefill/)
  })

  it('does not say its analyzers all run on DutchMeshCore data', () => {
    for (const [, text] of home.matchAll(/analyzersSub: '([^']*)'/g)) expect(text).not.toContain('DutchMeshCore')
  })

  it('loads no project logo from another site', () => {
    expect(projects).not.toMatch(/iconImg: 'https?:/)
  })
})

describe('Limburg', () => {
  it('has its own radio values, different from the rest of the country', () => {
    expect(NL_RADIO_LIMBURG.preset.value).toBe('Netherlands (Limburg)')
    expect([NL_RADIO_LIMBURG.spreadingFactor.value, NL_RADIO_LIMBURG.codingRate.value]).toEqual([8, 8])
    expect(NL_RADIO_LIMBURG.spreadingFactor.value).not.toBe(NL_RADIO.spreadingFactor.value)
  })
})

describe('firmware lists', () => {
  it('carry every maker group the Flasher explains, each with devices', () => {
    for (const [cfg, makers] of [
      [community, ['meshcore_dev', 'meshcomod']],
      [dmc, ['dutchmeshcore_repeater', 'dutchmeshcore_packetlog', 'dutchmeshcore', 'dutchmeshcore_companion', 'dutchmeshcore_comp_obs']],
    ] as const) {
      for (const maker of makers) expect(cfg.device.some(d => d.maker === maker), maker).toBe(true)
    }
  })

  it('only list files that can be fetched by absolute URL', () => {
    // FLASHER_BASE_URL is dead, so a relative name would be an undownloadable file.
    const names = [community, dmc].flatMap(c => c.device.flatMap(d => d.firmware.flatMap(f =>
      Object.values(f.version).flatMap(v => v.files.map(x => x.name)))))
    expect(names.filter(n => !n.startsWith('https://github.com/'))).toEqual([])
  })

  it('label a release by the version its tag carries', () => {
    const wrong = dmc.device.flatMap(d => d.firmware.flatMap(f => Object.entries(f.version).flatMap(([label, v]) => {
      const tag = v.files[0].name.match(/-v(\d+(?:\.\d+)+)\//)?.[1]
      return tag && !label.startsWith(tag) ? [`${label} <- ${v.files[0].name}`] : []
    })))
    expect(wrong).toEqual([])
  })
})

describe('community projects', () => {
  const page = (import.meta.glob('../pages/ConnectedProjectsPage.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)['../pages/ConnectedProjectsPage.tsx']
  const ids = Object.keys(PROJECTS) as (keyof typeof PROJECTS)[]

  it('list the projects the owner added and none that was removed', () => {
    const urls = ids.map(id => PROJECTS[id].url)
    expect(urls).toContain('https://meshcore.digitalecloud.nl/')
    expect(urls).toContain('https://meshcore-info.eu/')
    expect(urls.filter(u => /override\.nl/.test(u))).toEqual([])
    expect(new Set(urls.map(u => new URL(u).hostname)).size).toBe(urls.length)
  })

  // Owner, 2026-12-02: the home page lists only analyzers that get DMC data; MeshRank (read access
  // to the feed) moves to the connected projects, LetsMesh goes.
  it('list only analyzers with DutchMeshCore data on the home page', () => {
    expect(HOME_ANALYZERS.filter(p => !p.dmcFeed).map(p => p.name)).toEqual([])
    expect(HOME_ANALYZERS.map(p => p.url)).toEqual(expect.arrayContaining([PROJECTS.cornmeister.url, PROJECTS.analyzerEu.url]))
    expect(HOME_ANALYZERS.map(p => p.url)).not.toContain(PROJECTS.meshrank.url)
    expect(PROJECTS.meshrank.dmcFeed).toBe(true)
    expect(Object.values(PROJECTS).map(p => p.url).filter(u => /letsmesh/i.test(u))).toEqual([])
  })

  it('leave nothing of a removed project on the page', () => {
    expect(page).not.toMatch(/override/i)
    for (const [, id] of page.matchAll(/PROJECTS\.(\w+)\./g)) expect(ids).toContain(id)
  })

  it('show every project that is not only a home page analyzer', () => {
    for (const id of ids) if (PROJECTS[id].dmcFeed || !PROJECTS[id].homeAnalyzer) expect(page, id).toContain(`PROJECTS.${id}.`)
  })

  it('describe an entry in all three languages, or not at all', () => {
    for (const id of ids) {
      const desc = PROJECTS[id].desc
      if (!desc) continue
      for (const lang of ['nl', 'en', 'de'] as const) expect(desc[lang].length, `${id}/${lang}`).toBeGreaterThan(40)
      expect(new Set(Object.values(desc)).size).toBe(3)
    }
    expect(PROJECTS.digitalecloud.desc && PROJECTS.meshcoreInfo.desc).toBeTruthy()
  })

  it('only list projects on the page that receive the DutchMeshCore feed, as the page says', () => {
    const listed = ids.filter(id => page.includes(`PROJECTS.${id}.`))
    expect(listed.filter(id => !PROJECTS[id].dmcFeed)).toEqual([])
  })
})

describe('packet filter texts', () => {
  const texts = import.meta.glob(['../pages/Filter*.tsx'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>

  it('do not promise the RF packet filter on a room server', () => {
    for (const [file, text] of Object.entries(texts)) expect(text.match(/room[- ]server/gi) ?? [], file).toEqual([])
  })
})

describe('device labels', () => {
  const sources = import.meta.glob(['../../scripts/update-firmware-list.js', '../utils/dutchFlasherConfig.ts', '../utils/communityFirmwareConfigs.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>
  const labels = (file: string) => {
    const text = Object.entries(sources).find(([f]) => f.endsWith(file))![1].replace(/\r/g, '')
    const block = text.match(/DEVICE_LABELS[^=]*= \{([\s\S]*?)\n\}/)![1]
    return Object.fromEntries([...block.matchAll(/^\s*'?([^':\s]+)'?:\s*'([^']*)'/gm)].map(m => [m[1], m[2]]))
  }

  it.each(['dutchFlasherConfig.ts', 'communityFirmwareConfigs.ts'])('are the same in the list builder and %s', file => {
    expect(labels(file)).toEqual(labels('update-firmware-list.js'))
  })
})

describe('versions named in texts', () => {
  const texts = import.meta.glob(['../pages/*.tsx', '../components/flasher/firmwareHelpContent.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>

  it('only name a four-part DMC or meshcomod version that a list offers', () => {
    const offered = new Set([community, dmc].flatMap(c => c.device.flatMap(d => d.firmware.flatMap(f =>
      Object.keys(f.version).map(l => l.split(' ')[0].replace(/^v/, '').replace(/-dev$/, ''))))))
    for (const [file, text] of Object.entries(texts)) {
      for (const [, v] of text.matchAll(/v(d+.d+.d+.d)(?!d)/g)) expect(offered.has(v), `${file}: v${v}`).toBe(true)
    }
  })
})

describe('MQTT facts', () => {
  it('only offer presets the firmware has', () => {
    const offered = MQTT_CLI_PRESETS.map(p => p.id).filter(id => id !== 'none' && id !== 'custom')
    expect(offered.filter(id => !MQTT_PRESETS.includes(id))).toEqual([])
    expect(MQTT_COLLECTORS.map(c => c.preset).filter(id => !MQTT_PRESETS.includes(id))).toEqual([])
  })

  it('agree on the collectors everywhere they are listed', () => {
    for (const c of MQTT_COLLECTORS) {
      expect(new URL(c.url).hostname).toBe(c.host)
      expect(c.audience).toBe(c.host)
      expect(MCTOMQTT_BROKERS.find(b => b.id === c.mctomqttId)).toMatchObject({ server: c.host, port: c.port, audience: c.audience })
      expect(MQTT_CLI_PRESETS.map(p => p.id)).toContain(c.preset)
    }
  })

  // MQTTPresets.h: { "meshcore-analyzer-eu", "wss://mqtt.meshcore-analyzer.eu:443", "mqtt.meshcore-analyzer.eu", ..., MQTT_AUTH_JWT, ... }
  it('agree on the meshcore-analyzer.eu broker everywhere it is listed', () => {
    expect(MQTT_PRESETS).toContain(MQTT_ANALYZER.preset)
    expect(MQTT_ANALYZER.audience).toBe(MQTT_ANALYZER.host)
    expect(MCTOMQTT_BROKERS.find(b => b.id === MQTT_ANALYZER.preset)).toMatchObject({
      server: MQTT_ANALYZER.host, port: MQTT_ANALYZER.port, transport: 'websockets', auth: 'token', audience: MQTT_ANALYZER.audience,
    })
    expect(MQTT_CLI_PRESETS.find(p => p.id === MQTT_ANALYZER.preset)).toMatchObject({ auth: 'jwt', needsIata: true, credentials: [] })
  })

  it('have unique ids and a badge derived from the connection', () => {
    expect(new Set(MCTOMQTT_BROKERS.map(b => b.id)).size).toBe(MCTOMQTT_BROKERS.length)
    const badge = (id: string) => brokerBadge(MCTOMQTT_BROKERS.find(b => b.id === id)!)
    expect(badge('dutch-meshcore-1')).toBe(':443 WSS · TLS · token')
    expect(badge('meshcore-analyzer-eu')).toBe(':443 WSS · TLS · token')
  })

  it('do not offer a broker that refuses connections', () => {
    expect(MCTOMQTT_BROKERS.map(b => b.server)).not.toContain('mqtt.cornmeister.nl')
  })
})

describe('every record in src/data', () => {
  const records = [
    ...Object.entries(FIRMWARE), ...Object.entries(NL_RADIO), ...Object.entries(NL_RADIO_LIMBURG).map(([k, v]) => [`limburg ${k}`, v] as const), ...Object.entries(LINKS), ...Object.entries(PROJECTS),
    ['topic', MQTT_TOPIC_FORMAT],
    ...[...MQTT_COLLECTORS, MQTT_ANALYZER, ...MCTOMQTT_BROKERS, ...MQTT_CLI_PRESETS].map(r => ['id' in r ? r.id : r.preset, r]),
  ] as [string, { source: string; lastChecked: string }][]

  it.each(records)('%s names its source and a plausible check date', (_id, r) => {
    expect(r.source.length).toBeGreaterThan(10)
    expect(r.lastChecked).toMatch(/^20\d\d-\d\d-\d\d$/)
    const checked = new Date(`${r.lastChecked}T00:00:00Z`).getTime()
    expect(checked).not.toBeNaN()
    expect(checked).toBeLessThan(Date.now() + 24 * 3600 * 1000)
  })

  it('links over https', () => {
    for (const { url } of [...REFERENCE_LINKS, ...COMMUNITY_LINKS, ...HOME_ANALYZERS, ...Object.values(LINKS), ...Object.values(PROJECTS)]) {
      expect(url).toMatch(/^https:\/\//)
    }
  })
})

// The pages must read these facts from src/data, or they drift apart again.
describe('pages do not restate facts that live in src/data', () => {
  const pages = import.meta.glob('../pages/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

  it.each([
    ['HomePage.tsx', [NL_RADIO.frequencyMHz.value, 'collector1.', 'collector2.', `v${FIRMWARE.recommended.value}`, ...HOME_ANALYZERS.map(p => p.url), ...REFERENCE_LINKS.map(l => l.url)]],
    ['MctoMqttPage.tsx', MCTOMQTT_BROKERS.map(b => b.server)],
    ['ConnectedProjectsPage.tsx', Object.values(PROJECTS).map(p => `url: '${p.url}'`)],
    ['MqttCliPage.tsx', MQTT_CLI_PRESETS.filter(p => p.id !== 'none' && p.id !== 'custom').map(p => `id: '${p.id}'`)],
  ])('%s', (page, facts) => {
    const text = pages[`../pages/${page}`]
    expect(facts.filter(f => text.includes(f))).toEqual([])
  })
})
