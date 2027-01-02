import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildDmcConfig, buildDmcRepeaterConfig, dmcTagVersion, rollingChannel } from '../utils/dutchFlasherConfig'
import { compareVersionsDesc, sortVersionsDesc, versionChannel } from '../utils/flasherUtils'
import { meshcoreDevConfigFromReleases } from '../utils/communityFirmwareConfigs'
import type { FlasherConfig } from '../types'

// The nightly list builder. It must be honest: fetch every page, never write a list
// that lost a maker group, and report every failed source so the workflow run goes red.
const load = () => {
  const path = '../../scripts/update-firmware-list.js'
  return import(/* @vite-ignore */ path)
}

const asset = (name: string, created_at = '2026-11-23T04:00:00Z') => ({
  name, created_at, browser_download_url: `https://example.test/${created_at}/${name}`,
})

const config = (...makers: string[]): FlasherConfig => ({
  staticPath: '',
  role: {},
  notice: {},
  maker: Object.fromEntries(makers.map(m => [m, { name: m }])),
  device: makers.map(m => ({ maker: m, class: 'community' as const, name: `${m} board`, type: 'esp32' as const, firmware: [] })),
})

const versionsOf = (cfg: FlasherConfig, device: string) =>
  Object.keys(cfg.device.find(d => d.name === device)?.firmware[0].version ?? {}).map(k => k.split(' ')[0])

beforeEach(() => {
  for (const m of ['log', 'warn', 'error'] as const) vi.spyOn(console, m).mockImplementation(() => {})
})
afterEach(() => { vi.restoreAllMocks() })

describe('fetchAllReleases', () => {
  const page = (n: number, from = 0) => Array.from({ length: n }, (_, i) => ({ tag_name: `t${from + i}`, assets: [] }))
  const respond = (body: unknown, ok = true, status = 200) => ({ ok, status, json: async () => body })

  it('follows pagination until a short page', async () => {
    const { fetchAllReleases } = await load()
    const urls: string[] = []
    const releases = await fetchAllReleases('o', 'r', async (url: string) => {
      urls.push(url)
      return respond(urls.length === 1 ? page(100) : page(7, 100))
    })
    expect(releases).toHaveLength(107)
    expect(urls).toEqual([
      'https://api.github.com/repos/o/r/releases?per_page=100&page=1',
      'https://api.github.com/repos/o/r/releases?per_page=100&page=2',
    ])
  })

  it('throws when a page fails instead of returning a partial list', async () => {
    const { fetchAllReleases } = await load()
    let calls = 0
    await expect(fetchAllReleases('o', 'r', async () =>
      ++calls === 1 ? respond(page(100)) : respond({ message: 'rate limit' }, false, 403),
    )).rejects.toThrow(/403/)
  })

  it('throws when the API answers with something that is not a list', async () => {
    const { fetchAllReleases } = await load()
    await expect(fetchAllReleases('o', 'r', async () => respond({ message: 'nope' }))).rejects.toThrow(/list/)
  })

  it('retries a page after a server error, a network error and a cut-off body', async () => {
    const { fetchAllReleases } = await load()
    const waits: number[] = []
    const answers = [
      async () => respond(null, false, 504),
      async () => { throw new TypeError('fetch failed') },
      async () => ({ ...respond(null), json: async () => { throw new SyntaxError('Unexpected end of JSON input') } }),
      async () => respond(page(7)),
    ]
    let calls = 0
    const releases = await fetchAllReleases('o', 'r', () => answers[calls++](), async (ms: number) => { waits.push(ms) })
    expect(releases).toHaveLength(7)
    expect(calls).toBe(4)
    expect(waits).toEqual([5000, 15000, 30000])
  })

  it('gives up with the last error when the retries run out', async () => {
    const { fetchAllReleases } = await load()
    let calls = 0
    await expect(fetchAllReleases('o', 'r', async () => { calls++; return respond(null, false, 504) }, async () => {}))
      .rejects.toThrow('o/r releases page 1: HTTP 504')
    expect(calls).toBe(4)
  })

  it.each([403, 404, 429])('does not retry HTTP %i', async status => {
    const { fetchAllReleases } = await load()
    let calls = 0
    await expect(fetchAllReleases('o', 'r', async () => { calls++; return respond(null, false, status) }, async () => {}))
      .rejects.toThrow(`HTTP ${status}`)
    expect(calls).toBe(1)
  })
})

describe('updateList', () => {
  const src = (maker: string, build: () => Promise<FlasherConfig>) => ({ maker, build })
  const ok = (maker: string) => src(maker, async () => config(maker))
  const fails = (maker: string) => src(maker, async () => { throw new Error('HTTP 502') })
  const empty = (maker: string) => src(maker, async () => ({ ...config(maker), device: [] }))

  it('writes the merged list and reports no errors when every source answers', async () => {
    const { updateList } = await load()
    const write = vi.fn()
    const res = await updateList({ name: 'x', sources: [ok('a'), ok('b')], previous: config('a', 'b'), write })
    expect(res).toEqual({ written: true, errors: [] })
    expect(Object.keys(write.mock.calls[0][0].maker)).toEqual(['a', 'b'])
    expect(write.mock.calls[0][0].generated).toMatch(/^\d{4}-\d\d-\d\dT/)
  })

  it.each([['rejects', fails], ['comes back empty', empty]])(
    'keeps the previous file and reports an error when a listed maker %s', async (_label, bad) => {
      const { updateList } = await load()
      const write = vi.fn()
      const res = await updateList({ name: 'x', sources: [ok('a'), bad('b')], previous: config('a', 'b'), write })
      expect(write).not.toHaveBeenCalled()
      expect(res.written).toBe(false)
      expect(res.errors.join('\n')).toContain('b')
    })

  it('still reports an error when the failing maker was not listed before', async () => {
    const { updateList } = await load()
    const write = vi.fn()
    const res = await updateList({ name: 'x', sources: [ok('a'), fails('b')], previous: config('a'), write })
    expect(write).toHaveBeenCalledOnce()
    expect(res.written).toBe(true)
    expect(res.errors).toHaveLength(1)
  })

  it('does not write a list that lost a maker no source builds any more', async () => {
    const { updateList } = await load()
    const write = vi.fn()
    const res = await updateList({ name: 'x', sources: [ok('a')], previous: config('a', 'gone'), write })
    expect(write).not.toHaveBeenCalled()
    expect(res.errors.join('\n')).toContain('gone')
  })

  // A source that answers with a fraction of its releases is as bad as one that fails.
  const boards = (maker: string, n: number): FlasherConfig => ({
    ...config(maker),
    device: Array.from({ length: n }, (_, i) => ({ maker, class: 'community' as const, name: `board ${i}`, type: 'esp32' as const, firmware: [] })),
  })
  const merge = (...cs: FlasherConfig[]): FlasherConfig => ({ ...config(), device: cs.flatMap(c => c.device), maker: Object.assign({}, ...cs.map(c => c.maker)) })

  it.each([
    [147, 2, false], [10, 4, false], [5, 2, false],
    [10, 5, true], [5, 3, true], [2, 1, true], [10, 10, true], [10, 14, true],
  ])('a maker going from %i to %i boards: written = %s', async (before, after, written) => {
    const { updateList } = await load()
    const write = vi.fn()
    const res = await updateList({ name: 'x', sources: [src('a', async () => boards('a', after))], previous: boards('a', before), write })
    expect(res.written).toBe(written)
    expect(write).toHaveBeenCalledTimes(written ? 1 : 0)
    if (written) expect(res.errors).toEqual([])
    else expect(res.errors.join(' ')).toContain(`a ${before} to ${after}`)
  })

  it('checks every maker, so growth elsewhere cannot hide a collapse', async () => {
    const { updateList } = await load()
    const write = vi.fn()
    const res = await updateList({
      name: 'x',
      sources: [src('a', async () => boards('a', 300)), src('b', async () => boards('b', 1))],
      previous: merge(boards('a', 100), boards('b', 40)),
      write,
    })
    expect(write).not.toHaveBeenCalled()
    expect(res.errors).toHaveLength(1)
    expect(res.errors[0]).toContain('b 40 to 1')
  })

  it('has nothing to compare with on a first run', async () => {
    const { updateList } = await load()
    const write = vi.fn()
    expect(await updateList({ name: 'x', sources: [src('a', async () => boards('a', 1))], previous: null, write })).toEqual({ written: true, errors: [] })
  })

  it('writes nothing when every source fails, even without a previous file', async () => {
    const { updateList } = await load()
    const write = vi.fn()
    const res = await updateList({ name: 'x', sources: [fails('a')], previous: null, write })
    expect(write).not.toHaveBeenCalled()
    expect(res.errors.length).toBeGreaterThan(0)
  })
})

describe('version labels', () => {
  it('keeps the fourth version part of a DMC MQTT release tag', async () => {
    const { dmcTagVersion: fromScript } = await load()
    for (const fn of [dmcTagVersion, fromScript]) {
      expect(fn('dmc-repeater-mqtt-v1.18.0.1')).toBe('1.18.0.1')
      expect(fn('repeater-mqtt-v1.16.0')).toBe('1.16.0')
      expect(fn('dmc-room-server-mqtt-v1.16.0-dev')).toBe('1.16.0-dev')
      expect(fn('observer-mqtt-dev')).toBeFalsy()
    }
  })

  it('keeps the fourth version part of a rolling dev build', async () => {
    const { repeaterVersion, dmcMqttConfigFromReleases } = await load()
    expect(repeaterVersion('dmc-repeater-dev', 'dmc-repeater-', 'RAK_4631_repeater-v1.18.0.1-d3d8a99.zip')).toBe('1.18.0.1-dev')

    const bin = 'Heltec_v3_repeater_observer_mqtt-v1.18.0.1-f09ac79.bin'
    const script = dmcMqttConfigFromReleases([{ tag_name: 'observer-mqtt-dev', assets: [asset(bin)] }])
    const ts = buildDmcConfig([{ name: bin, download_url: 'https://example.test/x.bin', channel: 'dev' }])
    expect(versionsOf(script, 'Heltec V3')).toEqual(['1.18.0.1-dev'])
    expect(versionsOf(ts, 'Heltec V3')).toEqual(['1.18.0.1-dev'])
  })
})

describe('the poll test channel', () => {
  // `observer-mqtt-poll` carries the same version number as the stable release. Without its
  // own label it was listed as "v1.19.0.1", marked stable and above the real 1.19.0.1.
  const bin = (sha: string) => `Heltec_v3_repeater_observer_mqtt-v1.19.0.1-${sha}.bin`

  it('is listed apart from the stable release, and as a dev build', async () => {
    const { dmcMqttConfigFromReleases, rollingChannel: fromScript } = await load()
    for (const fn of [rollingChannel, fromScript]) expect(fn('observer-mqtt-poll')).toBe('poll')
    const script = dmcMqttConfigFromReleases([
      { tag_name: 'observer-mqtt-poll', assets: [asset(bin('c36511b'))] },
      { tag_name: 'dmc-repeater-mqtt-v1.19.0.1', assets: [asset(bin('2daf2e6'))] },
    ])
    expect([...versionsOf(script, 'Heltec V3')].sort()).toEqual(['1.19.0.1', '1.19.0.1-poll'])
    expect(versionChannel('1.19.0.1-poll')).toBe('dev')
  })

  it('comes after the dev build of the same version', () => {
    expect(sortVersionsDesc(['1.19.0.1-poll', '1.19.0.1-dev', '1.19.0.1'])).toEqual(['1.19.0.1', '1.19.0.1-dev', '1.19.0.1-poll'])
  })

  it('never lists a release without a version in its tag as stable', async () => {
    const { dmcMqttConfigFromReleases } = await load()
    const cfg = dmcMqttConfigFromReleases([{ tag_name: 'observer-mqtt-something', assets: [asset(bin('c36511b'))] }])
    expect(versionsOf(cfg, 'Heltec V3').map((v: string) => versionChannel(v))).toEqual(['dev'])
  })
})

describe('asset parsing', () => {
  // The Ebyte EoRa-S3 and ThinkNode M2 / M5 envs are named `*_Repeater`, with a capital.
  const names = ['ThinkNode_M2_Repeater-v1.18.0-81dbae5.bin', 'ThinkNode_M2_Repeater-v1.18.0-81dbae5-merged.bin']

  it('lists boards whose env spells the role with a capital', async () => {
    const script = await load()
    const dmc = [{ tag_name: 'dmc-repeater-v1.18.0.1', assets: names.map(n => asset(n)) }]
    const packetlog = [{ tag_name: 'dmc-repeater-packetlog-v1.18.0.1', assets: names.map(n => asset(n)) }]
    const official = [{ tag_name: 'repeater-v1.18.0', assets: names.map(n => asset(n)) }]
    for (const cfg of [
      script.dmcRepeaterConfigFromReleases(dmc),
      script.dmcPacketlogConfigFromReleases(packetlog),
      script.meshcoreDevConfigFromReleases(official),
      buildDmcRepeaterConfig(dmc),
      meshcoreDevConfigFromReleases(official),
    ]) {
      expect(cfg.device.map((d: { name: string }) => d.name)).toEqual(['ThinkNode M2'])
    }
  })

  it('lists the newest file when a rolling release still holds an older build', async () => {
    const { dmcMqttConfigFromReleases } = await load()
    const at = (sha: string, created: string) => asset(`Heltec_v3_repeater_observer_mqtt-v1.18.0.1-${sha}.bin`, created)
    const cfg = dmcMqttConfigFromReleases([{
      tag_name: 'observer-mqtt-dev',
      assets: [at('f09ac79', '2026-12-01T21:34:34Z'), at('a720e60', '2026-12-01T19:45:48Z')],
    }])
    expect(JSON.stringify(cfg.device)).toContain('f09ac79')
    expect(JSON.stringify(cfg.device)).not.toContain('a720e60')
  })
})

describe('official release window', () => {
  const official = (version: string, role: string) => ({
    tag_name: `${role}-v${version}`,
    assets: [asset(`Heltec_v3_${role === 'companion' ? 'companion_radio_ble' : role.replace('-', '_')}-v${version}-abc1234.bin`)],
  })
  const all = ['1.19.0', '1.18.0', '1.17.1', '1.9.1'].flatMap(v => ['room-server', 'repeater', 'companion'].map(r => official(v, r)))

  it('keeps whole versions, so no role is cut off halfway a version', async () => {
    const { newestOfficialReleases } = await load()
    const kept = newestOfficialReleases(all, 2).map((r: { tag_name: string }) => r.tag_name)
    expect(kept).toEqual([
      'room-server-v1.19.0', 'repeater-v1.19.0', 'companion-v1.19.0',
      'room-server-v1.18.0', 'repeater-v1.18.0', 'companion-v1.18.0',
    ])
  })

  it('orders versions by number and skips drafts', async () => {
    const { newestOfficialReleases } = await load()
    const kept = newestOfficialReleases([
      official('1.9.1', 'repeater'),
      official('1.10.0', 'repeater'),
      { ...official('1.20.0', 'repeater'), draft: true },
    ], 1).map((r: { tag_name: string }) => r.tag_name)
    expect(kept).toEqual(['repeater-v1.10.0'])
  })
})

describe('compareVersionsDesc', () => {
  it('puts a stable release above the dev build of the same version', () => {
    expect(sortVersionsDesc(['1.18.0.1-dev', '1.17.1', '1.18.0.1'])).toEqual(['1.18.0.1', '1.18.0.1-dev', '1.17.1'])
    expect(sortVersionsDesc(['1.18.0.1-dev – App update', '1.18.0.1 – App update']))
      .toEqual(['1.18.0.1 – App update', '1.18.0.1-dev – App update'])
    expect(sortVersionsDesc(['1.18.0-dev', '1.18.0.1'])).toEqual(['1.18.0.1', '1.18.0-dev'])
  })

  it('keeps a newer dev build above an older stable release', () => {
    expect(compareVersionsDesc('v1.18.0.2-dev', 'v1.18.0.1')).toBeLessThan(0)
  })

  it('compares numerically and keeps the label order between equal versions', () => {
    expect(sortVersionsDesc(['v1.9.0', 'v1.16.0', 'v1.18.0.10', 'v1.18.0.9'])).toEqual(['v1.18.0.10', 'v1.18.0.9', 'v1.16.0', 'v1.9.0'])
    // Unchanged: the merged image is still listed before the app update of one version.
    expect(sortVersionsDesc(['v1.18.0 – App update', 'v1.18.0 – Full flash']))
      .toEqual(['v1.18.0 – Full flash', 'v1.18.0 – App update'])
  })
})
