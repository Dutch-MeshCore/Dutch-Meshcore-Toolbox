import { describe, it, expect } from 'vitest'
import {
  ALL_FILTER_FEATURES, defaultFilterSettings, cloneFilterSettings, buildFilterCommands, detectFilterFeatures,
  assembleFilterSettings, readFilterFromDevice, parseSharedFilterSettings, serializeFilterSettings, filterPathMax,
  parseFilterWhitelistLimit, parseFilterPathFirst, parseFilterKeys, filterKeyListMore, parseFilterFlow, hasFlowGuard,
  parseFilterWatch, parseFilterAllows, parseFilterWhitelist, isAbsentReply, absentNames,
  FILTER_PATH_MAX, FILTER_PATH_MAX_LONG, type FilterReplies,
} from '../lib/config/filterCommands'

// Reply strings as Filter.cpp on dmc-dev (26f5c08e) prints them: MeshCore PRs #137
// (whitelist limit), #138 (path first), #141 (key rules), #142 (sweep / dead) and the
// STM32 lite build of #146 / #147.
const WL_LIMIT_OFF = '> Filter: whitelist limit off'
const WL_LIMIT_ON = '> Filter: whitelist limit 20/day, check 04 UTC in 5h12m, blocked 2'
const WL_LIMIT_NO_CLOCK = '> Filter: whitelist limit 20/day, check by uptime in 23h59m, blocked 0 (whitelist inactive)'
const WL_HELP_OLD = '> filter whitelist [ on | off | list | add [hash] <#name | Public | hex byte> | remove <name> ]'
const PATH_ANY = '> Filter: path match any hop'
const PATH_FIRST_2 = '> Filter: path match first 2 hops'
const PATH_FIRST_1 = '> Filter: path match first 1 hop'
const PATH_HELP_OLD = '> filter path [ list | add | remove ] <hex prefix, 2-8 digits>'
const KEY_PAGE_1 = 'A1B2C3D4E5F60708 3600s, 1122334455667788 600s, more: 3'
const KEY_PAGE_2 = '0102030405060708 block'
const KEY_HELP = '> filter key [ list [from] | clear | add <hex 8-16 digits> [secs] | remove <hex> ]'
const FLOW_GUARD = '> Filter: flow on, direct off, acl x4, req 3/60s, conv 6/20s, group 10/12s, anon 4/150s, sweep 4/60m, dead off'
const FLOW_132 = '> Filter: flow off, direct off, acl x4, req 3/60s, conv 6/20s, group 10/12s, anon 4/150s'
const absent = (name: string) => `> Filter: ${name} not supported on this board`

describe('whitelist daily limit (#137)', () => {
  it('parses the status line', () => {
    expect(parseFilterWhitelistLimit(WL_LIMIT_OFF)).toEqual({ limit: 0, hour: null })
    expect(parseFilterWhitelistLimit(WL_LIMIT_ON)).toEqual({ limit: 20, hour: 4 })
    expect(parseFilterWhitelistLimit(WL_LIMIT_NO_CLOCK)).toEqual({ limit: 20, hour: null })
    expect(parseFilterWhitelistLimit(WL_HELP_OLD)).toBeNull()
    expect(parseFilterWhitelistLimit(absent('whitelist'))).toBeNull()
  })

  it('sets the hour before the limit, inside the whitelist block', () => {
    const next = defaultFilterSettings()
    next.whitelist = ['#nl']
    next.whitelistEnabled = true
    next.whitelistLimit = 20
    next.whitelistLimitHour = 4
    expect(buildFilterCommands(next, defaultFilterSettings())).toEqual([
      'filter whitelist add #nl',
      'filter whitelist limit hour 4',
      'filter whitelist limit 20',
      'filter whitelist on',
    ])
    const off = cloneFilterSettings(next)
    off.whitelistLimit = 0
    expect(buildFilterCommands(off, next)).toEqual(['filter whitelist limit off'])
  })

  it('sends the hour again when the node did not show it', () => {
    const base = defaultFilterSettings()
    base.whitelistLimit = 20
    base.whitelistLimitHour = null
    const next = cloneFilterSettings(base)
    expect(next.whitelistLimitHour).toBeNull()
    next.whitelistLimitHour = 0
    expect(buildFilterCommands(next, base)).toEqual(['filter whitelist limit hour 0'])
    // Not when nobody touched it: the node may hold another hour.
    expect(buildFilterCommands(cloneFilterSettings(base), base)).toEqual([])
    expect(buildFilterCommands({ ...base, whitelistLimit: 30 }, base)).toEqual(['filter whitelist limit hour 0', 'filter whitelist limit 30'])
  })

  it('is left out without the feature', () => {
    const next = defaultFilterSettings()
    next.whitelistLimit = 20
    expect(buildFilterCommands(next, defaultFilterSettings(), { ...ALL_FILTER_FEATURES, whitelistLimit: false })).toEqual([])
  })
})

describe('path first (#138)', () => {
  it('parses the status line', () => {
    expect(parseFilterPathFirst(PATH_ANY)).toBe(0)
    expect(parseFilterPathFirst(PATH_FIRST_2)).toBe(2)
    expect(parseFilterPathFirst(PATH_FIRST_1)).toBe(1)
    expect(parseFilterPathFirst(PATH_HELP_OLD)).toBeNull()
  })

  it('comes after the path list', () => {
    const next = defaultFilterSettings()
    next.paths = ['A1B2']
    next.pathFirst = 2
    expect(buildFilterCommands(next, defaultFilterSettings())).toEqual(['filter path add A1B2', 'filter path first 2'])
    const any = cloneFilterSettings(next)
    any.pathFirst = 0
    expect(buildFilterCommands(any, next)).toEqual(['filter path first off'])
    expect(buildFilterCommands(next, defaultFilterSettings(), { ...ALL_FILTER_FEATURES, pathFirst: false }))
      .toEqual(['filter path add A1B2'])
  })

  it('knows how long the path list is', () => {
    expect(filterPathMax(ALL_FILTER_FEATURES)).toBe(FILTER_PATH_MAX_LONG)
    expect(filterPathMax({ ...ALL_FILTER_FEATURES, longPathList: false })).toBe(FILTER_PATH_MAX)
    expect(filterPathMax(undefined)).toBe(FILTER_PATH_MAX)
  })
})

describe('full-key rules (#141)', () => {
  it('parses a paged list', () => {
    expect(parseFilterKeys(KEY_PAGE_1)).toEqual([
      { prefix: 'A1B2C3D4E5F60708', secs: 3600 },
      { prefix: '1122334455667788', secs: 600 },
    ])
    expect(filterKeyListMore(KEY_PAGE_1)).toBe(3)
    expect(filterKeyListMore(KEY_PAGE_2)).toBeNull()
    expect(parseFilterKeys('A1B2C3D4 block: 12, 11223344 600s: 0')).toEqual([
      { prefix: 'A1B2C3D4', secs: 0 },
      { prefix: '11223344', secs: 600 },
    ])
    expect(parseFilterKeys('None')).toEqual([])
    expect(parseFilterKeys(KEY_HELP)).toBeNull()
    expect(parseFilterKeys(absent('key'))).toBeNull()
  })

  it('removes before it adds, and re-adds a changed throttle', () => {
    const base = defaultFilterSettings()
    base.keyRules = [{ prefix: 'A1B2C3D4', secs: 0 }, { prefix: '11223344', secs: 600 }]
    const next = cloneFilterSettings(base)
    next.keyRules = [{ prefix: '11223344', secs: 60 }, { prefix: 'A1B2C3D4E5F6', secs: 3600 }]
    expect(buildFilterCommands(next, base)).toEqual([
      'filter key remove A1B2C3D4',
      'filter key add 11223344 60',
      'filter key add A1B2C3D4E5F6 3600',
    ])
    const block = defaultFilterSettings()
    block.keyRules = [{ prefix: 'A1B2C3D4', secs: 0 }]
    expect(buildFilterCommands(block, defaultFilterSettings())).toEqual(['filter key add A1B2C3D4'])
  })
})

describe('login sweep and dead targets (#142)', () => {
  it('reads them from filter flow', () => {
    const f = parseFilterFlow(FLOW_GUARD)!
    expect(f.sweepTargets).toBe(4)
    expect(f.sweepMins).toBe(60)
    expect(f.deadRequests).toBe(0)
    expect(f.deadMins).toBe(10)
    expect(hasFlowGuard(FLOW_GUARD)).toBe(true)
    expect(hasFlowGuard(FLOW_132)).toBe(false)
  })

  it('sends them before the limiter comes on', () => {
    const next = defaultFilterSettings()
    next.flow.enabled = true
    next.flow.sweepTargets = 4
    next.flow.sweepMins = 60
    next.flow.deadRequests = 5
    next.flow.deadMins = 10
    expect(buildFilterCommands(next, defaultFilterSettings())).toEqual([
      'filter flow sweep 4 60', 'filter flow dead 5 10', 'filter flow on',
    ])
    const off = cloneFilterSettings(next)
    off.flow.sweepTargets = 0
    off.flow.sweepMins = 30   // a period without a budget is not sent
    expect(buildFilterCommands(off, next)).toEqual(['filter flow sweep off'])
    expect(buildFilterCommands(next, defaultFilterSettings(), { ...ALL_FILTER_FEATURES, guard: false }))
      .toEqual(['filter flow on'])
  })
})

describe('shared files', () => {
  it('round-trip the new settings and clamp bad ones', () => {
    const s = defaultFilterSettings()
    s.whitelistLimit = 20
    s.whitelistLimitHour = 4
    s.pathFirst = 2
    s.keyRules = [{ prefix: 'A1B2C3D4', secs: 0 }]
    s.flow.sweepTargets = 4
    s.paths = Array.from({ length: 16 }, (_, i) => (0xa0 + i).toString(16).toUpperCase())
    const back = parseSharedFilterSettings(serializeFilterSettings(s))!
    expect(back.whitelistLimit).toBe(20)
    expect(back.whitelistLimitHour).toBe(4)
    expect(back.pathFirst).toBe(2)
    expect(back.keyRules).toEqual([{ prefix: 'A1B2C3D4', secs: 0 }])
    expect(back.flow.sweepTargets).toBe(4)
    expect(back.paths).toHaveLength(16)
    const bad = parseSharedFilterSettings(JSON.stringify({
      enabled: true, whitelistLimit: 99999, pathFirst: 9,
      keyRules: [{ prefix: 'abc' }, { prefix: 'a1b2c3d4', secs: 70000 }, { prefix: 'A1B2C3D4' }],
      flow: { sweepTargets: 20, deadMins: 0 },
    }))!
    expect(bad.whitelistLimit).toBe(9999)
    expect(bad.pathFirst).toBe(3)
    expect(bad.keyRules).toEqual([{ prefix: 'A1B2C3D4', secs: 65535 }])
    expect(bad.flow.sweepTargets).toBe(8)
    expect(bad.flow.deadMins).toBe(1)
  })

  it('load an older file with the new settings at their defaults', () => {
    const s = parseSharedFilterSettings(JSON.stringify({ enabled: true }))!
    expect(s.whitelistLimit).toBe(0)
    expect(s.whitelistLimitHour).toBe(0)
    expect(s.pathFirst).toBe(0)
    expect(s.keyRules).toEqual([])
    expect(s.flow.sweepTargets).toBe(0)
  })
})

describe('STM32 lite build (#146, #147)', () => {
  it('reads an absent command as unsupported, not as a list entry', () => {
    expect(isAbsentReply(absent('watch'))).toBe(true)
    expect(parseFilterWatch(absent('watch'))).toBeNull()
    expect(parseFilterAllows(absent('allow'))).toBeNull()
    expect(parseFilterWhitelist(absent('whitelist'))).toBeNull()
    expect(absentNames([absent('watch'), 'None', absent('path first'), absent('watch')])).toEqual(['watch', 'path first'])
  })

  // The exact replies of a wio-e5 repeater on dmc-dev 26f5c08e: grouped help with the
  // lite names left out, and FILTER_ABSENT_REPLY for every left-out command.
  const LITE: Record<string, string> = {
    'filter': '> Filter on: Blocked [ Hops: 0 | Rate: 0 | Channel: 0 | Hash: 0 | Malformed: 0 ]',
    'filter hops': '[TYPE: MAX_HOPS]\n00: 8',
    'filter rate': '[TYPE: LIMIT,SECS,SOFT]\n00: 5,60,0',
    'filter channel list': 'None',
    'filter channel': '> filter channel [list | add [hash] | remove] <#name | Public>',
    'filter hash': '> Filter: minimal 1 bytes path hash size',
    'filter malformed': '> Filter: malformed text scan off',
    'filter dryrun': '> Filter: dry-run off',
    'filter advert': '> Filter: advert origin window 0h (cache 0/2048)',
    'filter age': '> Message age: max 60m, dropped 0',
    'filter path list': 'A1B2',
    'filter sender list': 'None',
    'filter text list': 'None',
    'filter watch list': absent('watch'),
    'filter allow list': absent('allow'),
    'filter snr': '> Filter: min SNR off',
    'filter loop': '> Filter: loop check on',
    'filter whitelist list': absent('whitelist'),
    'filter stats whitelist': absent('whitelist'),
    'filter path first': absent('path first'),
    'filter stats': '> filter stats [top|air|<topic>]\n> topics: filter help [limits|route|channels|content]',
    'filter help': '> filter [help|on|off|reset|dryrun|types|count|stats]\n> filter help [limits|route|channels|content]',
    'filter help limits': '> filter [hops|rate|snr|age|advert]\n> filter stats [hops|rate|snr|age|advert]',
    'filter help route': '> filter [path|loop|hash]\n> filter stats [path|loop|hash]',
    'filter help channels': '> filter [channel]\n> filter stats [channel]',
    'filter help content': '> filter [sender|text|malformed]\n> filter stats [sender|text|malformed]',
  }

  it('hides what the board left out and asks nothing it does not list', async () => {
    const sent: string[] = []
    const r = await readFilterFromDevice(async cmd => {
      sent.push(cmd)
      return LITE[cmd] ?? '> Filter: command error'
    })
    expect(r).not.toBeNull()
    const f = r!.features
    expect(f.lite).toBe(true)
    for (const k of ['watch', 'allow', 'whitelist', 'whitelistLimit', 'unscoped', 'flow', 'guard', 'key', 'pathFirst'] as const) {
      expect(f[k], k).toBe(false)
    }
    expect(f.loop).toBe(true)
    expect(f.age).toBe(true)
    expect(f.longPathList).toBe(true)
    expect(r!.settings.watch).toEqual([])
    expect(r!.settings.allows).toEqual([])
    expect(r!.settings.whitelist).toEqual([])
    expect(r!.settings.paths).toEqual(['A1B2'])
    for (const cmd of ['filter advert time', 'filter flow', 'filter key list', 'filter whitelist limit', 'filter hops unscoped', 'filter multipart']) {
      expect(sent).not.toContain(cmd)
    }
  })

  it('sends a lite board nothing for what it left out', () => {
    const f = detectFilterFeatures({
      status: LITE['filter'], hops: LITE['filter hops'], rate: LITE['filter rate'], channels: 'None', hash: '',
      malformed: '', watch: absent('watch'), allows: absent('allow'), whitelist: absent('whitelist'),
      whitelistStats: absent('whitelist'), pathFirst: absent('path first'), loop: LITE['filter loop'],
    } as FilterReplies)
    const next = defaultFilterSettings()
    next.watch = ['#bots']
    next.allows = [{ sender: 'Bob', channel: '' }]
    next.whitelist = ['#nl']
    next.pathFirst = 2
    next.keyRules = [{ prefix: 'A1B2C3D4', secs: 0 }]
    next.flow.enabled = true
    next.loopCheck = true
    expect(buildFilterCommands(next, defaultFilterSettings(), f)).toEqual(['filter loop on'])
  })
})

describe('current full firmware', () => {
  it('reads the new settings, with the key list in pages', async () => {
    const replies: Record<string, string> = {
      'filter': '> Filter on: Blocked [ Hops: 0 | Rate: 0 | Channel: 0 | Hash: 0 | Malformed: 0 ]',
      'filter whitelist list': '#nl (5F)',
      'filter stats whitelist': '> Whitelist: on, 1 channels, dropped 3\n  Limit 20/day: passed 4, over 1, blocked 1',
      'filter whitelist limit': WL_LIMIT_ON,
      'filter path first': PATH_FIRST_2,
      'filter stats': '> filter stats [top|air|<topic>]\n> topics: filter help [limits|route|channels|content]',
      'filter help': '> filter [help|on|off|reset|dryrun|types|count|stats]\n> filter help [limits|route|channels|content]',
      'filter help limits': '> filter [hops|rate|snr|age|advert|multipart|flow]\n> filter stats [hops|rate|snr|age|advert|unscoped|multipart|flow|sweep|dead]',
      'filter help route': '> filter [path|loop|hash|key]\n> filter stats [path|loop|hash|key]',
      'filter help channels': '> filter [channel|whitelist|watch]\n> filter stats [channel|whitelist]',
      'filter help content': '> filter [sender|text|allow|malformed]\n> filter stats [sender|text|allow|malformed]',
      'filter flow': FLOW_GUARD,
      'filter key list': KEY_PAGE_1,
      'filter key list 3': KEY_PAGE_2,
    }
    const r = await readFilterFromDevice(async cmd => replies[cmd] ?? '> Filter: command error')
    expect(r!.features.whitelistLimit).toBe(true)
    expect(r!.features.pathFirst).toBe(true)
    expect(r!.features.longPathList).toBe(true)
    expect(r!.features.key).toBe(true)
    expect(r!.features.guard).toBe(true)
    expect(r!.features.lite).toBe(false)
    expect(r!.settings.whitelistLimit).toBe(20)
    expect(r!.settings.whitelistLimitHour).toBe(4)
    expect(r!.settings.pathFirst).toBe(2)
    expect(r!.settings.keyRules.map(k => k.prefix)).toEqual(['A1B2C3D4E5F60708', '1122334455667788', '0102030405060708'])
    expect(r!.settings.flow.sweepTargets).toBe(4)
  })

  it('treats firmware from before these PRs as without them', () => {
    const f = detectFilterFeatures({
      status: '> Filter on: Blocked [ Hops: 0 ]', hops: '', rate: '', channels: 'None', hash: '', malformed: '',
      whitelistLimit: WL_HELP_OLD, pathFirst: PATH_HELP_OLD, flow: FLOW_132,
    })
    expect(f.whitelistLimit).toBe(false)
    expect(f.pathFirst).toBe(false)
    expect(f.longPathList).toBe(false)
    expect(f.guard).toBe(false)
    expect(f.key).toBe(false)
    expect(f.lite).toBe(false)
    expect(assembleFilterSettings({ status: '', hops: '', rate: '', channels: '', hash: '', malformed: '', pathFirst: PATH_HELP_OLD }).pathFirst).toBe(0)
  })
})
