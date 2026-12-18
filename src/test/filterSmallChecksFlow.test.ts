// The un-scoped hop limits, multipart check and advert time check (MeshCore PR #131)
// and the per-flow limits (MeshCore PR #132). Reply strings are taken from those PRs.
import { describe, it, expect } from 'vitest'
import {
  defaultFilterSettings, cloneFilterSettings, buildFilterCommands, detectFilterFeatures,
  parseFilterUnscoped, parseFilterMultipart, parseFilterAdvertTime, parseFilterFlow, filterTopics,
  bracketWords, isGroupedFilterHelp, filterHelpGroups, readFilterNames,
  parseSharedFilterSettings, serializeFilterSettings, readFilterFromDevice, ALL_FILTER_FEATURES,
} from '../lib/config/filterCommands'

const STATS_HELP_131 = '> filter stats [hops|rate|channel|hash|malformed|top|advert|path|air|sender|text|allow|age|snr|loop|whitelist|unscoped|multipart]'
const STATS_HELP_132 = '> filter stats [ hops | rate | channel | hash | malformed | top | advert | path | air | sender | text | allow | age | snr | loop | whitelist | flow ]'
const STATS_HELP_OLD = '> filter stats [ hops | rate | channel | hash | malformed | top | advert | path | air | sender | text | allow | age | snr | loop | whitelist ]'

describe('parsers', () => {
  it('reads the un-scoped hop limits', () => {
    const u = parseFilterUnscoped('> Unscoped max hops: 00:2,07:1')!
    expect(u[0]).toBe(2)
    expect(u[7]).toBe(1)
    expect(u[5]).toBeNull()
    expect(parseFilterUnscoped('> Filter: no unscoped hop limits')).toEqual(Array(12).fill(null))
    expect(parseFilterUnscoped("> Filter: syntax error 'filter hops <type> <max_hops>'")).toBeNull()
  })

  it('reads the multipart and advert time checks', () => {
    expect(parseFilterMultipart('> Filter: multipart check on')).toBe(true)
    expect(parseFilterMultipart('> filter [help|on]')).toBeNull()
    expect(parseFilterAdvertTime('> Filter: advert time on, skew 30m (cache 87/256)')).toEqual({ enabled: true, skewMins: 30 })
    expect(parseFilterAdvertTime('> Filter: error <hours> range is 0-720')).toBeNull()
  })

  it('reads the flow settings, with a class that is off', () => {
    const f = parseFilterFlow('> Filter: flow on, direct off, acl x8, req 5/60s, conv 6/20s, group off, anon 4/150s')!
    expect(f.enabled).toBe(true)
    expect(f.direct).toBe(false)
    expect(f.acl).toBe(8)
    expect(f.classes.req).toEqual({ burst: 5, secs: 60 })
    expect(f.classes.group).toEqual({ burst: 0, secs: 12 })
    expect(parseFilterFlow(STATS_HELP_132)).toBeNull()
  })

  it('finds the newer topics in the stats help, with or without spaces', () => {
    expect(filterTopics(STATS_HELP_131)).toEqual({ unscoped: true, flow: false })
    expect(filterTopics(STATS_HELP_132)).toEqual({ unscoped: false, flow: true })
    expect(filterTopics(STATS_HELP_OLD)).toEqual({ unscoped: false, flow: false })
  })
})

describe('commands', () => {
  it('sends un-scoped limits, multipart and advert time, skew before on', () => {
    const base = defaultFilterSettings()
    const next = cloneFilterSettings(base)
    next.unscopedHops[7] = 1
    next.multipart = true
    next.advertSkewMins = 30
    next.advertTime = true
    expect(buildFilterCommands(next, base)).toEqual([
      'filter hops unscoped 7 1',
      'filter multipart on',
      'filter advert time 30',
      'filter advert time on',
    ])
    expect(buildFilterCommands(base, next)).toEqual([
      'filter hops unscoped 7 off',
      'filter multipart off',
      'filter advert time 60',
      'filter advert time off',
    ])
    expect(buildFilterCommands(next, base, { ...ALL_FILTER_FEATURES, unscoped: false })).toEqual([])
  })

  it('sets the flow buckets before switching the limiter on', () => {
    const base = defaultFilterSettings()
    const next = cloneFilterSettings(base)
    next.flow.classes.req = { burst: 5, secs: 60 }
    next.flow.classes.group.burst = 0
    next.flow.direct = true
    next.flow.acl = 8
    next.flow.enabled = true
    expect(buildFilterCommands(next, base)).toEqual([
      'filter flow req 5 60',
      'filter flow group 0 12',
      'filter flow direct on',
      'filter flow acl 8',
      'filter flow on',
    ])
    expect(buildFilterCommands(next, base, { ...ALL_FILTER_FEATURES, flow: false })).toEqual([])
  })
})

describe('shared files', () => {
  it('round-trips the new settings', () => {
    const s = defaultFilterSettings()
    s.unscopedHops[0] = 2
    s.multipart = true
    s.advertTime = true
    s.advertSkewMins = 120
    s.flow.enabled = true
    s.flow.classes.anon = { burst: 2, secs: 300 }
    expect(parseSharedFilterSettings(serializeFilterSettings(s))).toEqual(s)
  })

  it('clamps out-of-range values and loads older files at the defaults', () => {
    const s = parseSharedFilterSettings(JSON.stringify({
      enabled: true, advertSkewMins: 99999, unscopedHops: [70, 'x'],
      flow: { enabled: true, acl: 40, classes: { req: { burst: 999, secs: 0 } } },
    }))!
    expect(s.advertSkewMins).toBe(10080)
    expect(s.unscopedHops[0]).toBe(64)
    expect(s.unscopedHops[1]).toBeNull()
    expect(s.flow.acl).toBe(16)
    expect(s.flow.classes.req).toEqual({ burst: 255, secs: 1 })
    expect(s.flow.classes.conv).toEqual({ burst: 6, secs: 20 })
    const old = parseSharedFilterSettings(JSON.stringify({ enabled: true }))!
    expect(old.flow).toEqual(defaultFilterSettings().flow)
    expect(old.advertSkewMins).toBe(60)
  })
})

describe('reading from a device', () => {
  function device(statsHelp: string) {
    const sent: string[] = []
    const send = async (cmd: string) => {
      sent.push(cmd)
      if (cmd === 'filter') return '> Filter on: Blocked [ Hops: 0 ]'
      if (cmd === 'filter stats') return statsHelp
      if (cmd === 'filter hops unscoped') return '> Unscoped max hops: 07:1'
      if (cmd === 'filter multipart') return '> Filter: multipart check on'
      if (cmd === 'filter advert time') return '> Filter: advert time on, skew 30m (cache 3/256)'
      if (cmd === 'filter flow') return '> Filter: flow on, direct on, acl x4, req 3/60s, conv 6/20s, group 10/12s, anon 4/150s'
      return '> Filter: command error'
    }
    return { sent, send }
  }

  it('never asks older firmware for `filter advert time`', async () => {
    const d = device(STATS_HELP_OLD)
    const out = await readFilterFromDevice(d.send)
    expect(d.sent).not.toContain('filter advert time')
    expect(d.sent).not.toContain('filter hops unscoped')
    expect(d.sent).not.toContain('filter flow')
    expect(out!.features.unscoped).toBe(false)
    expect(out!.features.flow).toBe(false)
  })

  it('reads both groups when the stats help lists them', async () => {
    const d = device('> filter stats [hops|rate|loop|whitelist|unscoped|multipart|flow]')
    const out = await readFilterFromDevice(d.send)
    expect(out!.features.unscoped).toBe(true)
    expect(out!.features.flow).toBe(true)
    expect(out!.settings.unscopedHops[7]).toBe(1)
    expect(out!.settings.multipart).toBe(true)
    expect(out!.settings.advertSkewMins).toBe(30)
    expect(out!.settings.flow.direct).toBe(true)
  })

  it('detects nothing from empty replies', () => {
    const f = detectFilterFeatures({ status: '', hops: '', rate: '', channels: '', hash: '', malformed: '' })
    expect(f.unscoped).toBe(false)
    expect(f.flow).toBe(false)
  })
})

// MeshCore PR #135: help in groups. Strings as the firmware sends them.
const GROUPED_STATS = '> filter stats [top|air|<topic>]\n> topics: filter help [limits|route|channels|content]'
const GROUPED_HELP = '> filter [help|on|off|reset|dryrun|types|count|stats]\n> filter help [limits|route|channels|content]'
const GROUPS: Record<string, string> = {
  limits: '> filter [hops|rate|snr|age|advert|multipart]\n> filter stats [hops|rate|snr|age|advert|unscoped|multipart]',
  route: '> filter [path|loop|hash]\n> filter stats [path|loop|hash]',
  channels: '> filter [channel|whitelist|watch]\n> filter stats [channel|whitelist]',
  content: '> filter [sender|text|allow|malformed]\n> filter stats [sender|text|allow|malformed]',
}

function grouped(groups: Record<string, string>, help = GROUPED_HELP, stats = GROUPED_STATS) {
  const sent: string[] = []
  const send = async (cmd: string) => {
    sent.push(cmd)
    if (cmd === 'filter') return '> Filter on: Blocked [ Hops: 0 ]'
    if (cmd === 'filter stats') return stats
    if (cmd === 'filter help') return help
    if (cmd.startsWith('filter help ')) return groups[cmd.slice(12)] ?? help
    if (cmd === 'filter hops unscoped') return '> Filter: no unscoped hop limits'
    if (cmd === 'filter multipart') return '> Filter: multipart check off'
    if (cmd === 'filter advert time') return '> Filter: advert time off, skew 60m (cache 0/256)'
    if (cmd === 'filter flow') return '> Filter: flow off, direct off, acl x4, req 3/60s, conv 6/20s, group 10/12s, anon 4/150s'
    return '> Filter: command error'
  }
  return { sent, send }
}

describe('grouped filter help (MeshCore #135)', () => {
  it('recognises the grouped format from either reply, and not the flat one', () => {
    expect(isGroupedFilterHelp(GROUPED_STATS)).toBe(true)
    expect(isGroupedFilterHelp(GROUPED_HELP)).toBe(true)
    expect(isGroupedFilterHelp(STATS_HELP_131)).toBe(false)
    expect(isGroupedFilterHelp(STATS_HELP_OLD)).toBe(false)
  })

  it('reads the groups from the reply and skips placeholders', () => {
    expect(filterHelpGroups(GROUPED_HELP)).toEqual(['limits', 'route', 'channels', 'content'])
    expect(filterHelpGroups(GROUPED_STATS)).toEqual(['limits', 'route', 'channels', 'content'])
    expect(bracketWords(GROUPED_STATS, 'filter stats')).toEqual(['top', 'air'])
    expect(bracketWords(GROUPS.limits, 'filter')).toEqual(['hops', 'rate', 'snr', 'age', 'advert', 'multipart'])
  })

  it('collects rule commands and stats topics from every group', async () => {
    const d = grouped(GROUPS)
    const names = await readFilterNames(d.send)
    expect(d.sent).toEqual(['filter stats', 'filter help', 'filter help limits', 'filter help route', 'filter help channels', 'filter help content'])
    for (const n of ['unscoped', 'multipart', 'loop', 'whitelist', 'malformed', 'dryrun']) expect(names.has(n)).toBe(true)
    expect(names.has('flow')).toBe(false)
  })

  it('detects the #131 checks and flow from the groups and reads them', async () => {
    const withFlow = { ...GROUPS, limits: GROUPS.limits.replace('multipart]', 'multipart|flow]').replace('multipart]', 'multipart|flow]') }
    const out = await readFilterFromDevice(grouped(withFlow).send)
    expect(out!.features.unscoped).toBe(true)
    expect(out!.features.flow).toBe(true)
  })

  it('takes a fifth group it has never heard of', async () => {
    const help = GROUPED_HELP.replace('content]', 'content|radio]')
    const d = grouped({ ...GROUPS, radio: '> filter [flow]\n> filter stats [flow]' }, help)
    const out = await readFilterFromDevice(d.send)
    expect(d.sent).toContain('filter help radio')
    expect(out!.features.flow).toBe(true)
  })

  it('never asks for `filter advert time` when no group lists the #131 checks (#135 as merged)', async () => {
    const asMerged = { ...GROUPS, limits: '> filter [hops|rate|snr|age|advert]\n> filter stats [hops|rate|snr|age|advert]' }
    const d = grouped(asMerged)
    const out = await readFilterFromDevice(d.send)
    expect(d.sent).not.toContain('filter advert time')
    expect(out!.features.unscoped).toBe(false)
  })

  it('keeps working on flat firmware without asking for the help groups', async () => {
    const d = grouped(GROUPS, '> filter [help|on|off]', STATS_HELP_131)
    const names = await readFilterNames(d.send)
    expect(d.sent).toEqual(['filter stats'])
    expect(names.has('unscoped')).toBe(true)
  })
})
