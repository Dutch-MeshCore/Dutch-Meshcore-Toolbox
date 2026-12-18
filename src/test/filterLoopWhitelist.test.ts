import { describe, it, expect } from 'vitest'
import {
  defaultFilterSettings, cloneFilterSettings, buildFilterCommands, assembleFilterSettings,
  detectFilterFeatures, parseFilterLoop, parseFilterWhitelist, parseFilterWhitelistEnabled,
  normalizeWhitelistEntry, isWhitelistHashByte, parseSharedFilterSettings, serializeFilterSettings,
  readFilterFromDevice, ALL_FILTER_FEATURES, COMPANION_FILTER_FEATURES,
} from '../lib/config/filterCommands'

// What firmware without these features answers (Filter.cpp before PR #129/#130).
const OLD_HELP = '> filter [help|on|off|reset|dryrun|types|count|stats|hops|rate|channel|hash|malformed|advert|path|sender|text|watch|allow|age|snr]'
const OLD_STATS_HELP = '> filter stats [ hops | rate | channel | hash | malformed | top | advert | path | air | sender | text | allow | age | snr ]'

describe('loop check', () => {
  it('parses the state', () => {
    expect(parseFilterLoop('> Filter: loop check on')).toBe(true)
    expect(parseFilterLoop('> Filter: loop check off')).toBe(false)
    expect(parseFilterLoop(OLD_HELP)).toBeNull()
  })

  it('sends on or off, only to firmware that has it', () => {
    const base = defaultFilterSettings()
    const next = cloneFilterSettings(base)
    next.loopCheck = true
    expect(buildFilterCommands(next, base)).toEqual(['filter loop on'])
    expect(buildFilterCommands(base, next)).toEqual(['filter loop off'])
    expect(buildFilterCommands(next, base, { ...ALL_FILTER_FEATURES, loop: false })).toEqual([])
    expect(buildFilterCommands(next, base, COMPANION_FILTER_FEATURES)).toEqual([])
  })
})

describe('channel whitelist', () => {
  it('normalizes hash bytes and refuses other names', () => {
    expect(normalizeWhitelistEntry('5a')).toBe('5A')
    expect(normalizeWhitelistEntry('0x5a')).toBe('5A')
    expect(normalizeWhitelistEntry('0X0f')).toBe('0F')
    expect(normalizeWhitelistEntry('#regio-noord')).toBe('#regio-noord')
    expect(normalizeWhitelistEntry('Public')).toBe('Public')
    expect(normalizeWhitelistEntry('ops')).toBeNull()
    expect(normalizeWhitelistEntry('5A5')).toBeNull()
    expect(isWhitelistHashByte('5A')).toBe(true)
    expect(isWhitelistHashByte('#5A')).toBe(false)
  })

  it('parses the list, with hash-only entries', () => {
    expect(parseFilterWhitelist('Public (11),#regio-noord (5F),#bots (a3 hash),5A (5A hash)')).toEqual({
      channels: ['Public', '#regio-noord', '#bots', '5A'],
      hashOnly: ['#bots', '5A'],
    })
    expect(parseFilterWhitelist('None')).toEqual({ channels: [], hashOnly: [] })
    expect(parseFilterWhitelist(OLD_HELP)).toBeNull()
  })

  it('reads on/off from filter stats whitelist', () => {
    expect(parseFilterWhitelistEnabled('> Filter: whitelist off')).toBe(false)
    expect(parseFilterWhitelistEnabled('> Whitelist: on, 3 channels, dropped 2210')).toBe(true)
    expect(parseFilterWhitelistEnabled('> Whitelist: on, 0 channels (empty, inactive), dropped 0')).toBe(true)
    expect(parseFilterWhitelistEnabled(OLD_STATS_HELP)).toBeNull()
  })

  it('adds the entries before switching it on, and a hash byte never takes `hash`', () => {
    const base = defaultFilterSettings()
    const next = cloneFilterSettings(base)
    next.whitelist = ['Public', '#bots', '5A']
    next.whitelistHashOnly = ['#bots', '5A']
    next.whitelistEnabled = true
    expect(buildFilterCommands(next, base)).toEqual([
      'filter whitelist add Public',
      'filter whitelist add hash #bots',
      'filter whitelist add 5A',
      'filter whitelist on',
    ])
    expect(buildFilterCommands(base, next)).toEqual([
      'filter whitelist remove Public',
      'filter whitelist remove #bots',
      'filter whitelist remove 5A',
      'filter whitelist off',
    ])
  })

  it('re-adds an entry to switch its mode', () => {
    const base = defaultFilterSettings()
    base.whitelist = ['#bots']
    const next = cloneFilterSettings(base)
    next.whitelistHashOnly = ['#bots']
    expect(buildFilterCommands(next, base)).toEqual(['filter whitelist add hash #bots'])
    expect(buildFilterCommands(base, next)).toEqual(['filter whitelist add #bots'])
  })

  it('sends nothing to firmware without it', () => {
    const base = defaultFilterSettings()
    const next = cloneFilterSettings(base)
    next.whitelist = ['Public']
    next.whitelistEnabled = true
    expect(buildFilterCommands(next, base, { ...ALL_FILTER_FEATURES, whitelist: false })).toEqual([])
  })
})

describe('shared files', () => {
  it('round-trips the loop check and the whitelist', () => {
    const s = defaultFilterSettings()
    s.loopCheck = true
    s.whitelistEnabled = true
    s.whitelist = ['Public', '#bots', '5A']
    s.whitelistHashOnly = ['#bots']
    expect(parseSharedFilterSettings(serializeFilterSettings(s))).toEqual(s)
  })

  it('cleans whitelist entries and loads older files at the defaults', () => {
    const s = parseSharedFilterSettings(JSON.stringify({
      enabled: true, whitelist: ['0x5a', 'ops', '#bots', '#bots'], whitelistHashOnly: ['5A', '#bots', '#gone'],
    }))!
    expect(s.whitelist).toEqual(['5A', '#bots'])
    expect(s.whitelistHashOnly).toEqual(['#bots'])
    const old = parseSharedFilterSettings(JSON.stringify({ enabled: true }))!
    expect(old.loopCheck).toBe(false)
    expect(old.whitelistEnabled).toBe(false)
    expect(old.whitelist).toEqual([])
  })

  it('clones settings saved before these fields existed', () => {
    const legacy = defaultFilterSettings() as Partial<ReturnType<typeof defaultFilterSettings>>
    delete legacy.loopCheck
    delete legacy.whitelist
    delete legacy.whitelistHashOnly
    delete legacy.whitelistEnabled
    const c = cloneFilterSettings(legacy as ReturnType<typeof defaultFilterSettings>)
    expect(c.loopCheck).toBe(false)
    expect(c.whitelist).toEqual([])
    expect(c.whitelistHashOnly).toEqual([])
    expect(c.whitelistEnabled).toBe(false)
  })
})

describe('reading from a device', () => {
  const base = {
    status: '> Filter on: Blocked [ Hops: 0 ]', hops: '', rate: '', channels: 'None', hash: '', malformed: '',
  }

  it('detects both features and reads their values', () => {
    const replies = {
      ...base,
      loop: '> Filter: loop check on',
      whitelist: 'Public (11),5A (5A hash)',
      whitelistStats: '> Whitelist: on, 2 channels, dropped 7',
    }
    const f = detectFilterFeatures(replies)
    expect(f.loop).toBe(true)
    expect(f.whitelist).toBe(true)
    const s = assembleFilterSettings(replies)
    expect(s.loopCheck).toBe(true)
    expect(s.whitelistEnabled).toBe(true)
    expect(s.whitelist).toEqual(['Public', '5A'])
    expect(s.whitelistHashOnly).toEqual([])
  })

  it('leaves them off on older builds', () => {
    const f = detectFilterFeatures({ ...base, loop: OLD_HELP, whitelist: OLD_HELP, whitelistStats: OLD_STATS_HELP })
    expect(f.loop).toBe(false)
    expect(f.whitelist).toBe(false)
  })

  it('sends the read commands', async () => {
    const sent: string[] = []
    const out = await readFilterFromDevice(async cmd => {
      sent.push(cmd)
      if (cmd === 'filter') return '> Filter on: Blocked [ Hops: 0 ]'
      if (cmd === 'filter loop') return '> Filter: loop check off'
      if (cmd === 'filter whitelist list') return 'None'
      if (cmd === 'filter stats whitelist') return '> Filter: whitelist off'
      return '> Filter: command error'
    })
    expect(sent).toEqual(expect.arrayContaining(['filter loop', 'filter whitelist list', 'filter stats whitelist']))
    expect(out!.features.loop).toBe(true)
    expect(out!.features.whitelist).toBe(true)
    expect(out!.settings.whitelist).toEqual([])
  })
})
