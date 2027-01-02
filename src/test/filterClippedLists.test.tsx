import { useState } from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import FilterSettingsForm from '../components/config/FilterSettingsForm'
import FilterShareControls from '../components/config/FilterShareControls'
import FilterImportPanel from '../components/config/FilterImportPanel'
import { skippedText } from '../components/config/clippedLists'
import { planSettings, serializeFilterTemplate, parseFilterTemplate } from '../lib/config/filterTemplates'
import {
  ALL_FILTER_FEATURES, FILTER_LIST_KINDS, SETTING_DEPENDS_ON, assembleFilterSettings, buildFilterCommands, cloneFilterSettings,
  defaultFilterSettings, keepClippedLists, parseFilterAllows, parseFilterChannels, parseFilterHashOnly, parseFilterPaths,
  parseFilterRate, parseFilterRules, parseFilterWatch, parseFilterWhitelist, parseSharedFilterSettings,
  readFilterFromDevice, serializeFilterSettings, type FilterListKind, type FilterReplies, type FilterSettings,
} from '../lib/config/filterCommands'
import { LangProvider } from '../hooks/useLang'
import schema from '../../public/filter-templates/schema.json'

// FilterStat::Buf (FilterStats.h on dmc-dev): a 160-byte buffer that refuses a fragment
// that does not fit, and markTruncated("..") which cuts into the text when it has to.
function firmwareReply(fragments: string[], cap = 160): string {
  let out = ''
  for (const f of fragments) {
    if (out.length + f.length >= cap) return out.slice(0, cap - 3) + '..'
    out += f
  }
  return out
}
const names = (items: string[], mode = '') => firmwareReply(items.map((n, i) => `${i ? ',' : ''}${n} (A3${mode})`))
const allows = (items: string[]) => firmwareReply(items.flatMap((n, i) => (i ? [',', n] : [n])))
const rules = (items: string[][], cap?: number) => firmwareReply(items.flatMap((r, i) => (i ? [',', ...r] : r)), cap)
const rates = (lines: string[]) =>
  firmwareReply(['[TYPE: LIMIT,SECS,SOFT]', ...lines.map((l, i) => `\n${String(i).padStart(2, '0')}: ${l}`)])

const BASE: FilterReplies = { status: '> Filter on: Blocked [ Hops: 0 ]', hops: '', rate: '', channels: 'None', hash: '', malformed: '' }
const read = (r: Partial<FilterReplies>) => assembleFilterSettings({ ...BASE, ...r })
const TWELVE = Array.from({ length: 12 }, (_, i) => `#channel-${String(i).padStart(2, '0')}`)

const RULES = Array.from({ length: 8 }, (_, i) => [`Spammer-${i}* throttle 600s`, ' 50%'])

describe('a list reply that was cut short', () => {
  const cases: [FilterListKind, Partial<FilterReplies>, Partial<FilterReplies>, (s: FilterSettings) => unknown[]][] = [
    ['channels', { channels: names(TWELVE) }, { channels: names(TWELVE.slice(0, 3)) }, s => s.channels],
    ['whitelist', { whitelist: names(TWELVE) }, { whitelist: names(TWELVE.slice(0, 3)) }, s => s.whitelist],
    ['watch', { watch: names(['Public', ...TWELVE]) }, { watch: names(['Public', '#bots']) }, s => s.watch],
    ['paths', { paths: 'A1B2,C3..' }, { paths: 'A1B2,C3' }, s => s.paths],
    ['allows', { allows: allows(TWELVE.map(n => `Alice@${n}`)) }, { allows: 'Alice@#a,Bob@any' }, s => s.allows],
    ['senders', { senders: rules(RULES) }, { senders: rules(RULES.slice(0, 2)) }, s => s.senders],
    ['texts', { texts: rules(RULES) }, { texts: rules(RULES.slice(0, 2)) }, s => s.texts],
    ['keys', { keys: 'A1B2C3D4 block, more: 2' }, { keys: 'A1B2C3D4 block, more: 2, 1122334455667788 60s' }, s => s.keyRules],
    ['forged', { forged: ['011E,01C8,more: 3', '0490,more: 3'] }, { forged: ['011E,01C8,more: 3', '0490'] }, s => s.forgedHops],
  ]

  it('covers every list kind', () => {
    expect(cases.map(c => c[0]).sort()).toEqual([...FILTER_LIST_KINDS].sort())
  })

  it.each(cases)('%s: remembers the cut and keeps what was read', (kind, clipped, whole, items) => {
    const cut = read(clipped)
    expect(cut.clipped).toEqual([kind])
    expect(items(cut).length).toBeGreaterThan(0)
    const full = read(whole)
    expect(full.clipped).toBeUndefined()
    expect(items(full).length).toBeGreaterThan(0)
  })

  it('leaves replies of older firmware and empty lists as they were', () => {
    const s = read({ channels: '#a (A3),#b (5F)', senders: 'None', texts: '> Filter: command error', paths: '' })
    expect(s.clipped).toBeUndefined()
    expect(s.channels).toEqual(['#a', '#b'])
  })

  it('drops an entry the ".." marker cut into', () => {
    // Without a comma in front of the marker the last rule may lack its percentage.
    expect(parseFilterRules('A block,B throttle 60s..')).toEqual([{ pattern: 'A', secs: 0, prob: 100 }])
    expect(parseFilterRules('A block,B throttle 60s,..')!.map(r => r.pattern)).toEqual(['A', 'B'])
    expect(parseFilterChannels('#a (A3),#b (5..')).toEqual(['#a'])
    expect(parseFilterChannels('#a (A3),#b (5F has..')).toEqual(['#a'])
    // A full-length path reply may have lost the end of its last prefix.
    const full = Array(17).fill('A1B2C3D4').join(',') + ',A1B2'
    expect(full + '..').toHaveLength(159)
    expect(parseFilterPaths(full + '..')).not.toContain('A1B2')
  })

  it('never reads a wrong entry, wherever the cut falls', () => {
    for (let pad = 1; pad <= 30; pad++) {
      const list = [`#${'x'.repeat(pad)}`, ...TWELVE]
      for (const mode of ['', ' hash']) {
        const reply = names(list, mode)
        expect(read({ channels: reply }).clipped, reply).toEqual(['channels'])
        expect(list, reply).toEqual(expect.arrayContaining(parseFilterChannels(reply)))
        expect(parseFilterHashOnly(reply)).toEqual(mode ? parseFilterChannels(reply) : [])
      }
      const allowList = list.map(n => `Bob@${n}`)
      const reply = allows(allowList)
      expect(read({ allows: reply }).clipped, reply).toEqual(['allows'])
      expect(allowList).toEqual(expect.arrayContaining(parseFilterAllows(reply)!.map(a => `${a.sender}@${a.channel}`)))
      for (const cap of [160, 158]) {   // the companion's buffer is 158
        const ruleList = [['y'.repeat(pad) + ' block'], ...Array.from({ length: 7 }, (_, i) => [`Spam${i} throttle 65535s`, ' 5%'])]
        const text = rules(ruleList, cap)
        expect(read({ texts: text }).clipped, text).toEqual(['texts'])
        for (const r of parseFilterRules(text)!) if (r.pattern.startsWith('Spam')) expect([r.secs, r.prob], text).toEqual([65535, 5])
      }
    }
  })

  it('does not take a name that ends in ".." for a cut', () => {
    const s = read({
      channels: '#a (A3),#wait.. (5F)', whitelist: '#wait.. (5F)', watch: 'Public (11),ops.. (5F key)',
      allows: 'Alice@Public,Bob@#wait..', senders: 'Bob.. block', texts: '.. block',
    })
    expect(s.clipped).toBeUndefined()
    expect(s.channels).toEqual(['#a', '#wait..'])
    expect(parseFilterWhitelist('#wait.. (5F)')!.channels).toEqual(['#wait..'])
    expect(parseFilterWatch('Public (11),ops.. (5F key)')).toEqual(['ops..'])
    expect(s.allows[1]).toEqual({ sender: 'Bob', channel: '#wait..' })
    expect(s.senders[0].pattern).toBe('Bob..')
  })

  it('takes a name with the word "unknown" for a name, not for an error reply', () => {
    const list = ['#unknown', ...TWELVE]
    const s = read({
      channels: names(list), whitelist: names(list), watch: names(['Public', ...list]),
      allows: allows(list.map(n => `unknown@${n}`)),
      senders: rules([['unknown block'], ...RULES]), texts: rules([['unknown block'], ...RULES]),
    })
    expect(s.clipped).toEqual(['channels', 'whitelist', 'watch', 'senders', 'texts', 'allows'])
    expect([s.channels[0], s.whitelist[0], s.watch[0]]).toEqual(['#unknown', '#unknown', '#unknown'])
    expect([s.senders[0].pattern, s.texts[0].pattern, s.allows[0].sender]).toEqual(['unknown', 'unknown', 'unknown'])
    // Whole lists, also with the words the firmware starts its other replies with.
    expect(parseFilterRules('unknown block,Bob block')!.map(r => r.pattern)).toEqual(['unknown', 'Bob'])
    expect(parseFilterRules('filter block')!.map(r => r.pattern)).toEqual(['filter'])
    expect(parseFilterRules('Filter: throttle 60s')!.map(r => r.pattern)).toEqual(['Filter:'])
    expect(parseFilterRules('Error: block')!.map(r => r.pattern)).toEqual(['Error:'])
  })

  it.each([
    'Unknown command', '> Unknown command', 'Error: unknown command', 'Error: unsupported', 'unknown config: filter',
    '> Filter: command error', "> Filter: syntax error 'filter loop <on | off>'", '> Filter: error channel is #name or Public',
    '> Filter: allow not supported on this board', '> filter sender|text [ list | add <pattern> [secs] [prob] | remove <pattern> ]',
    'Failed', '',
  ])('takes %j for a reply without a list', reply => {
    expect(parseFilterRules(reply)).toBeNull()
    expect(parseFilterAllows(reply)).toBeNull()
    expect(parseFilterPaths(reply)).toBeNull()
    expect(parseFilterWatch(reply)).toBeNull()
    expect(parseFilterWhitelist(reply)).toBeNull()
    expect(read({ channels: reply, senders: reply, keys: reply }).clipped).toBeUndefined()
    expect(read({ channels: reply }).channels).toEqual([])
  })

  it('marks the rate limits the reply had no room for, and only those', () => {
    const reply = rates(Array(12).fill('20,3600,10'))
    expect(reply.endsWith('..')).toBe(true)
    const s = read({ rate: reply })
    const seen = parseFilterRate(reply)
    s.perType.forEach((p, i) => expect(!!p.rateUnread, String(i)).toBe(seen[i] === undefined))
    expect(s.perType[0].rateLimit).toBe(20)
    expect(s.perType[11].rateUnread).toBe(true)
    // Complete, and v1.17.1 without a marker: as before.
    expect(read({ rate: rates(Array(12).fill('5,60,0')) }).perType.some(p => p.rateUnread)).toBe(false)
    expect(read({ rate: '[TYPE: LIMIT,SECS]\n00: 5,60' }).perType.some(p => p.rateUnread)).toBe(false)
  })

  it('marks the key rules when a later page is lost', async () => {
    const replies: Record<string, string> = {
      'filter': '> Filter on: Blocked [ Hops: 0 | Rate: 0 | Channel: 0 | Hash: 0 | Malformed: 0 ]',
      'filter stats': '> filter stats [top|air|<topic>]\n> topics: filter help [route]',
      'filter help': '> filter [help]\n> filter help [route]',
      'filter help route': '> filter [path|key]',
      'filter key list': 'A1B2C3D4 block, more: 2',
      'filter key list 2': '1122334455667788 60s',
    }
    const get = (r: Record<string, string>) => readFilterFromDevice(async c => r[c] ?? '> Filter: command error')
    expect((await get(replies))!.settings.clipped).toBeUndefined()
    const lost = (await get({ ...replies, 'filter key list 2': '' }))!
    expect(lost.settings.clipped).toEqual(['keys'])
    expect(lost.settings.keyRules).toEqual([{ prefix: 'A1B2C3D4', secs: 0 }])
  })
})

/** A node with an entry in every list, all of them cut short. */
function clippedNode(kinds: readonly FilterListKind[] = FILTER_LIST_KINDS): FilterSettings {
  const s = defaultFilterSettings()
  s.channels = ['#a', '#b']
  s.hashOnly = ['#b']
  s.whitelist = ['#w']
  s.paths = ['A1B2']
  s.watch = ['#bots']
  s.senders = [{ pattern: 'Bob', secs: 0, prob: 100 }]
  s.texts = [{ pattern: 'spam', secs: 0, prob: 100 }]
  s.allows = [{ sender: 'Alice', channel: '' }]
  s.keyRules = [{ prefix: 'A1B2C3D4', secs: 0 }]
  s.forgedHops = ['011E']
  if (kinds.length > 0) s.clipped = [...kinds]
  return s
}

/** A profile that differs from it in every list. */
function profile(): FilterSettings {
  const s = defaultFilterSettings()
  s.enabled = true
  s.ageMins = 60
  s.channels = ['#c']
  s.whitelist = ['5A']
  s.whitelistEnabled = true
  s.paths = ['C3']
  s.watch = ['#news']
  s.senders = [{ pattern: 'Eve', secs: 60, prob: 100 }]
  s.forgedHops = ['0490']
  return s
}

describe('rules with a comma in the pattern', () => {
  const COMMA = 'x{2,4} block,Bob throttle 60s,.{100,} block 50%,a,b throttle 5s 20%'
  const PARSED = [
    { pattern: 'x{2,4}', secs: 0, prob: 100 }, { pattern: 'Bob', secs: 60, prob: 100 },
    { pattern: '.{100,}', secs: 0, prob: 50 }, { pattern: 'a,b', secs: 5, prob: 20 },
  ]

  it('reads them as one rule', () => {
    expect(parseFilterRules(COMMA)).toEqual(PARSED)
    expect(read({ texts: COMMA, senders: COMMA }).clipped).toBeUndefined()
    // Words of the grammar inside a pattern.
    expect(parseFilterRules('block block,x,block throttle 5s,>y block')!.map(r => r.pattern)).toEqual(['block', 'x,block', '>y'])
  })

  it('changes one rule without touching the others', () => {
    const base = read({ texts: 'x{2,4} block,Bob throttle 60s' })
    const next = cloneFilterSettings(base)
    next.texts[1].secs = 120
    expect(buildFilterCommands(next, base)).toEqual(['filter text remove Bob', 'filter text add Bob 120'])
  })

  it('reads a cut list up to the cut, wherever that falls', () => {
    const list = ['x{2,4}', 'y,,', ',z', '.{100,}', 'a{1,2}b{3,}', 'q,block', 'Bob', 'w{2,3}'].map(p => [`${p} throttle 65535s`, ' 5%'])
    for (let pad = 1; pad <= 30; pad++) for (const cap of [160, 158]) {
      const all = [['p'.repeat(pad) + ' block'], ...list]
      const text = rules(all, cap)
      expect(read({ texts: text }).clipped, text).toEqual(['texts'])
      const got = parseFilterRules(text)!
      expect(got.length).toBeGreaterThan(2)
      got.forEach((r, i) => expect(all[i].join(''), text).toBe(`${r.pattern} ${r.secs ? `throttle ${r.secs}s 5%` : 'block'}`))
    }
  })

  it.each([
    'A block,B throttle', 'A block,B', 'A block,', 'A block,B blocks,C block', 'A block;B block', 'A block B block',
  ])('locks the list when part of %j is not a rule', reply => {
    const s = read({ senders: reply })
    expect(s.clipped).toEqual(['senders'])
    expect(s.senders.every(r => r.pattern === 'A')).toBe(true)
  })

  it('locks the allow exceptions when a comma makes them unreadable', () => {
    const s = read({ allows: 'Alice@any,x{2,4}@any,Bob@#nl' })
    expect(s.clipped).toEqual(['allows'])
    expect(s.allows).toEqual([{ sender: 'Alice', channel: '' }])
  })

  it('survives a shared file, a template and the schema', () => {
    const s = defaultFilterSettings()
    s.texts = PARSED
    s.senders = PARSED
    const file = parseSharedFilterSettings(serializeFilterSettings(s))!
    expect([file.texts, file.senders]).toEqual([PARSED, PARSED])
    const t = parseFilterTemplate(serializeFilterTemplate(
      { id: 'x', name: 'x', description: 'x', author: 'x', minFirmware: 'v1.19.0.1', tags: [] }, s))
    expect(t.template!.settings.texts).toEqual(PARSED)
    const pattern = new RegExp(schema.definitions.rule.properties.pattern.pattern)
    for (const r of PARSED) expect(r.pattern).toMatch(pattern)
    expect('a b').not.toMatch(pattern)
    expect(parseSharedFilterSettings('{"enabled":true,"texts":[{"pattern":"a b"}]}')!.texts).toEqual([])
    // The firmware splits a command on spaces only.
    expect(buildFilterCommands(file, defaultFilterSettings())).toContain('filter text add .{100,} 0 50')
  })
})

describe('channel names with a comma', () => {
  it('reads them as one name in every list of channels', () => {
    const s = read({
      channels: '#a,b (5F),#c (A3 hash),#d,(1F),e (07 hash)', whitelist: '#a,b (5F),5A (5A hash),#x,y (A3 hash)',
      watch: 'Public (11),#a,b (5F),ops (5F key),#z (A3)',
    })
    expect(s.channels).toEqual(['#a,b', '#c', '#d,(1F),e'])
    expect(s.hashOnly).toEqual(['#c', '#d,(1F),e'])
    expect(s.whitelist).toEqual(['#a,b', '5A', '#x,y'])
    expect(s.whitelistHashOnly).toEqual(['#x,y'])
    expect(s.watch).toEqual(['#a,b', 'ops', '#z'])
    expect(s.clipped).toBeUndefined()
    expect(parseFilterChannels('> Public (11), #a,b (5F)')).toEqual(['Public', '#a,b'])
  })

  it('reads a cut list up to the cut, wherever that falls', () => {
    const list = ['#a,b', '#,', '#hash,(5F)', '#key,,x', ...TWELVE.map(n => `${n},z`)]
    for (let pad = 1; pad <= 30; pad++) for (const mode of ['', ' hash', ' key']) {
      const all = [`#${'p'.repeat(pad)},q`, ...list]
      const reply = names(all, mode)
      const got = parseFilterChannels(reply)
      expect(got.length).toBeGreaterThan(3)
      expect(got, reply).toEqual(all.slice(0, got.length))
      expect(read({ channels: reply, whitelist: reply, watch: reply }).clipped, reply).toEqual(['channels', 'whitelist', 'watch'])
    }
  })

  it('sends the whole name to another node', () => {
    const node = read({ channels: '#a,b (5F)', whitelist: '#a,b (5F hash)' })
    const file = parseSharedFilterSettings(serializeFilterSettings(node))!
    const empty = { ...defaultFilterSettings(), enabled: node.enabled }
    expect(buildFilterCommands(file, empty)).toEqual(['filter channel add #a,b', 'filter whitelist add hash #a,b'])
    expect(buildFilterCommands(empty, node)).toEqual(['filter channel remove #a,b', 'filter whitelist remove #a,b'])
  })
})

describe('commands for a list that was cut short', () => {
  it('sends nothing for any clipped list', () => {
    const base = clippedNode()
    for (const target of [profile(), defaultFilterSettings()]) {
      const cmds = buildFilterCommands(target, base)
      expect(cmds.filter(c => /^filter (channel|path|watch|sender|text|allow|key|forged|whitelist)\b/.test(c))).toEqual([])
    }
    // Not `filter on` either: that would put the old lists to work. Nor the age limit, which
    // would also count on the channels the node watches.
    expect(buildFilterCommands(profile(), base)).toEqual([])
  })

  it.each([...FILTER_LIST_KINDS])('%s: leaves only that list alone', kind => {
    const all = buildFilterCommands(profile(), clippedNode([]))
    const cmds = buildFilterCommands(profile(), clippedNode([kind]))
    expect(cmds.length).toBeLessThan(all.length)
    expect(all).toEqual(expect.arrayContaining(cmds))
    // Rules, exceptions and watched channels only work together, and `filter on` starts them.
    const rules = ['sender', 'text', 'allow', 'watch', 'age', 'on']
    const topics: Record<FilterListKind, string[]> = {
      channels: ['channel', 'on'], whitelist: ['whitelist'], paths: ['path', 'on'], watch: rules, senders: rules,
      texts: rules, allows: rules, keys: ['key', 'on'], forged: ['forged', 'on'],
    }
    for (const c of all) if (!cmds.includes(c)) expect(topics[kind]).toContain(c.split(' ')[1])
  })

  it('still switches a clipped whitelist on and off by hand', () => {
    const base = clippedNode(['whitelist'])
    const next = cloneFilterSettings(base)
    next.whitelistEnabled = true
    next.whitelistLimit = 20
    expect(buildFilterCommands(next, base)).toEqual(['filter whitelist limit 20', 'filter whitelist on'])
  })

  it('still sets the run of a clipped made-up hops list', () => {
    const base = clippedNode(['forged'])
    const next = cloneFilterSettings(base)
    next.forgedRun = 4
    expect(buildFilterCommands(next, base)).toEqual(['filter forged run 4'])
  })

  it('sends no rate limit for a type that was not read, and its hops as usual', () => {
    const base = defaultFilterSettings()
    base.perType[11].rateUnread = true
    const next = defaultFilterSettings()
    for (const i of [10, 11]) next.perType[i] = { hops: 4, rateLimit: 9, rateSecs: 30, soft: 0 }
    expect(buildFilterCommands(next, base)).toEqual(['filter hops 10 4', 'filter hops 11 4', 'filter rate 10 9 30'])
  })
})

describe('importing next to a clipped list', () => {
  it('keeps the list of the node and says which lists were skipped', () => {
    const base = clippedNode(['channels', 'whitelist'])
    base.perType[11].rateUnread = true
    const { settings, skipped } = keepClippedLists(profile(), base)
    expect(settings.channels).toEqual(['#a', '#b'])
    expect(settings.hashOnly).toEqual(['#b'])
    expect(settings.clipped).toEqual(['channels', 'whitelist'])
    expect(settings.perType[11].rateUnread).toBe(true)
    expect(settings.paths).toEqual(['C3'])
    expect(skipped).toEqual({ lists: ['channels', 'whitelist'], rates: [11], kept: ['enabled', 'whitelistEnabled'] })
    // Not switched on with a list the profile did not write.
    expect(settings.whitelistEnabled).toBe(false)
    const text = skippedText(skipped, 'en')
    expect(text).toMatch(/Blocked channels, Whitelisted channels, Rate limits \(CONTROL\)/)
    expect(text).toMatch(/Left unchanged.*could make a skipped list drop more: Filter on\/off, Whitelist on\/off\.$/)
  })

  it('has nothing to say about complete lists', () => {
    const { settings, skipped } = keepClippedLists(profile(), clippedNode([]), true)
    expect(settings).toEqual(profile())
    expect(skippedText(skipped, 'en')).toBe('')
  })

  /** Blocks everybody, except eight senders. */
  function blockAll(): FilterSettings {
    const s = defaultFilterSettings()
    s.enabled = true
    s.ageMins = 60
    s.senders = [{ pattern: '*', secs: 0, prob: 100 }]
    s.allows = Array.from({ length: 8 }, (_, i) => ({ sender: `PA${i}XYZ-Home`, channel: '#dutch-chat' }))
    return s
  }
  /** The same as its node can send it: 6 of the 8 exceptions. */
  function blockAllCut(): FilterSettings {
    const s = blockAll()
    s.allows = s.allows.slice(0, 6)
    s.clipped = ['allows']
    return s
  }

  it('leaves sender and text rules alone when their exceptions are not all known', () => {
    const file = parseSharedFilterSettings(serializeFilterSettings(blockAllCut()))!
    const { settings, skipped } = keepClippedLists(file, defaultFilterSettings(), true)
    expect(settings.senders).toEqual([])
    expect(skipped).toMatchObject({ lists: ['allows'], kept: ['senders'] })
    expect(skippedText(skipped, 'en')).toMatch(/Allow exceptions.*Left unchanged.*Sender rules/)
    expect(buildFilterCommands(file, defaultFilterSettings())).toEqual(['filter age 60', 'filter on'])
    // The other way round: the exceptions of the node are the ones that were cut.
    const node = defaultFilterSettings()
    node.allows = [{ sender: 'Bob', channel: '' }]
    node.clipped = ['allows']
    const target = blockAll()
    target.allows = [{ sender: 'Alice', channel: '' }]
    expect(planSettings(target, node).send).toEqual(['filter age 60', 'filter on'])
  })

  it('keeps the exceptions of rules that could not be read', () => {
    const node = blockAll()
    node.clipped = ['senders']
    const target = defaultFilterSettings()
    target.enabled = true
    target.senders = [{ pattern: 'Eve', secs: 0, prob: 100 }]
    const { settings, skipped } = keepClippedLists(target, node, true)
    expect(settings.allows).toHaveLength(8)
    expect(skipped).toMatchObject({ lists: ['senders'], kept: ['allows'] })
    expect(buildFilterCommands(target, node)).toEqual(['filter age off'])
  })

  it('skips a list the file has only in part, also when the node shows the same part', () => {
    // Both could be cut at the same place and still differ in what follows.
    const node = defaultFilterSettings()
    node.allows = blockAllCut().allows
    node.clipped = ['allows']
    const { settings, skipped } = keepClippedLists(blockAllCut(), node, true)
    expect(settings.senders).toEqual([])
    expect(skipped).toMatchObject({ lists: ['allows'], kept: ['senders'] })
    expect(planSettings(blockAllCut(), node).send.filter(c => c.startsWith('filter sender'))).toEqual([])
  })

  it('still edits the rules of a node with cut exceptions by hand', () => {
    const next = cloneFilterSettings(blockAllCut())
    next.senders.push({ pattern: 'Eve', secs: 0, prob: 100 })
    expect(buildFilterCommands(next, blockAllCut())).toContain('filter sender add Eve')
  })

  it('does not switch the filter on when that starts a whitelist it could not replace', () => {
    const node = defaultFilterSettings()
    node.whitelistEnabled = true
    node.whitelist = ['#old']
    node.clipped = ['whitelist']
    const target = defaultFilterSettings()
    target.enabled = true
    target.whitelistEnabled = true
    target.whitelist = ['#new']
    const { settings, skipped } = keepClippedLists(target, node, true)
    expect(settings.enabled).toBe(false)
    expect(skipped.kept).toEqual(['enabled'])
    expect(planSettings(target, node).send).toEqual([])
    // Without a whitelist in the profile, or with the filter already on, nothing old starts.
    expect(planSettings({ ...target, whitelistEnabled: false }, node).send).toEqual(['filter whitelist off', 'filter on'])
    expect(keepClippedLists(target, { ...node, enabled: true }, true)).toMatchObject({ settings: { enabled: true }, skipped: { kept: [] } })
    // By hand it still goes on.
    expect(buildFilterCommands({ ...node, enabled: true }, node)).toEqual(['filter on'])
  })

  it('does not switch the filter on when that starts old sender or text rules', () => {
    const node = { ...blockAllCut(), enabled: false }
    const target = defaultFilterSettings()
    target.enabled = true
    const plan = planSettings(target, node)
    expect(plan.send).toEqual(['filter age off'])
    expect(plan.clipped.kept).toEqual(['enabled', 'senders'])
  })

  it('has a decision for every setting', () => {
    // A new setting: can changing it make a skipped list drop more? See SETTING_DEPENDS_ON.
    expect(Object.keys(SETTING_DEPENDS_ON).sort()).toEqual([...Object.keys(defaultFilterSettings()), 'clipped'].sort())
  })

  /** A running node with every setting off its default, and a profile that changes them all. */
  function runningNode(): FilterSettings {
    const s = clippedNode([])
    Object.assign(s, {
      enabled: true, dryrun: true, whitelistEnabled: true, whitelistHashOnly: ['#w'], whitelistLimit: 200, whitelistLimitHour: 4,
      airLimit: 50, pathFirst: 1, forgedRun: 4, ageMins: 600, echoMins: 30,
    })
    return s
  }
  function everythingElse(): FilterSettings {
    const s = profile()
    Object.assign(s, {
      hashOnly: ['#c'], minHashBytes: 2, malformed: true, dryrun: false, advertHours: 12, snrMin: -5, loopCheck: true,
      whitelistHashOnly: [], whitelistLimit: 0, whitelistLimitHour: 0, multipart: true, advertTime: true, advertSkewMins: 5,
      texts: [{ pattern: 'x', secs: 0, prob: 100 }], allows: [], pathFirst: 0, keyRules: [{ prefix: '1122334455', secs: 5 }],
      airGate: true, airLimit: 10, forgedRun: 2, unscopedHops: s.unscopedHops.map(() => 2),
    })
    s.flow.enabled = true
    s.perType[2].hops = 3
    return s
  }

  it.each([...FILTER_LIST_KINDS])('%s: keeps every setting that decides what the skipped list does', kind => {
    const node = runningNode()
    node.clipped = [kind]
    const target = everythingElse()
    const { settings, skipped } = keepClippedLists(target, node, true)
    const group = ['senders', 'texts', 'allows', 'watch'].includes(kind) ? 'rules' : kind
    for (const [f, on] of Object.entries(SETTING_DEPENDS_ON) as [keyof FilterSettings, string][]) {
      // The filter and the whitelist are on in both.
      if (['clipped', 'watchKeys', 'enabled', 'whitelistEnabled'].includes(f)) continue
      expect(target[f], `${f} differs in the test data`).not.toEqual(runningNode()[f])
      // Every list is in use, so leaving dry-run would always start one.
      const kept = on === group || f === 'dryrun'
      expect(settings[f], f).toEqual(kept ? node[f] : target[f])
      if (kept) expect([...skipped.kept, ...skipped.lists.flatMap(k => LIST_OF[k])], f).toContain(f)
    }
    expect(skippedText(skipped, 'en')).not.toMatch(/undefined/)
    expect(skippedText(skipped, 'nl')).toMatch(/Ongewijzigd gelaten.*Dry-run/)
    expect(skippedText(skipped, 'de')).toMatch(/Unverändert gelassen.*Dry-run/)
  })
  const LIST_OF: Record<FilterListKind, string[]> = {
    channels: ['channels', 'hashOnly'], whitelist: ['whitelist', 'whitelistHashOnly'], paths: ['paths'], watch: ['watch'],
    senders: ['senders'], texts: ['texts'], allows: ['allows'], keys: ['keyRules'], forged: ['forgedHops'],
  }

  it('leaves dry-run on when old rules only counted until now', () => {
    const node = { ...blockAllCut(), dryrun: true }
    const target = { ...defaultFilterSettings(), enabled: true, ageMins: 60 }
    expect(planSettings(target, node).send).toEqual([])
    expect(planSettings(target, node).clipped.kept).toEqual(['dryrun', 'senders'])
    // Not running yet: it may start as a dry run, but not for real.
    const off = { ...blockAllCut(), enabled: false }
    expect(planSettings(target, off).send).toEqual([])
    expect(planSettings(target, off, ALL_FILTER_FEATURES, true).send).toEqual(['filter dryrun on', 'filter on'])
    // By hand it goes live.
    expect(buildFilterCommands({ ...node, dryrun: false }, node)).toEqual(['filter dryrun off'])
  })

  it('does not let old rules read another channel', () => {
    const target = { ...defaultFilterSettings(), enabled: true, ageMins: 60, watch: ['#news'], senders: [{ pattern: 'Eve', secs: 0, prob: 100 }] }
    const plan = planSettings(target, blockAllCut())
    expect(plan.send).toEqual([])
    expect(plan.clipped.kept).toEqual(['watch', 'senders'])
    // The other way round: new rules, and a node that watches more channels than it could tell.
    const node = { ...defaultFilterSettings(), enabled: true, watch: ['#a'], clipped: ['watch' as const] }
    expect(planSettings(target, node).send).toEqual([])
    expect(planSettings(target, node).clipped.kept).toEqual(['ageMins', 'senders'])
  })

  it('keeps the whitelist limit and the airtime gate of a node whose whitelist was cut', () => {
    const node = { ...defaultFilterSettings(), enabled: true, whitelistEnabled: true, whitelist: ['#old'], whitelistLimit: 200, whitelistLimitHour: null, clipped: ['whitelist' as const] }
    // The gate lets whitelisted channels through, so it depends on the list too.
    const target = { ...defaultFilterSettings(), enabled: true, whitelistEnabled: true, whitelist: ['#news'], airGate: true }
    const plan = planSettings(target, node)
    expect(plan.send).toEqual([])
    expect(plan.clipped.kept).toEqual(['whitelistLimit', 'airGate'])
    expect(skippedText(plan.clipped, 'en')).toMatch(/Left unchanged.*: Whitelist limit, Airtime gate\.$/)
  })

  it('does not switch the filter on with a rate limit that is not known', () => {
    const node = defaultFilterSettings()
    node.perType[11].rateUnread = true
    const target = { ...defaultFilterSettings(), enabled: true }
    expect(planSettings(target, node).send).toEqual([])
    // A node on the firmware default has nothing old to start.
    const file = cloneFilterSettings(target)
    file.perType[11].rateUnread = true
    expect(planSettings(file, defaultFilterSettings()).send).toEqual(['filter on'])
  })

  it('plans a template without the clipped list, and reports it', () => {
    const plan = planSettings(profile(), clippedNode(['channels']))
    expect(plan.send.filter(c => c.startsWith('filter channel'))).toEqual([])
    expect(plan.skipped).toEqual([])
    expect(plan.clipped.lists).toEqual(['channels'])
    // The geofence generator starts from the node's own settings: nothing to report.
    const own = cloneFilterSettings(clippedNode(['channels']))
    own.paths = ['C3']
    expect(planSettings(own, clippedNode(['channels']), ALL_FILTER_FEATURES, false, false).clipped.lists).toEqual([])
  })

  it('carries the mark in an export, so a partial list never replaces a whole one', () => {
    const node = clippedNode(['channels'])
    node.perType[11].rateUnread = true
    const file = parseSharedFilterSettings(serializeFilterSettings(node))!
    expect(file.clipped).toEqual(['channels'])
    expect(file.perType[11].rateUnread).toBe(true)
    const other = defaultFilterSettings()
    other.channels = ['#a', '#z']
    const cmds = buildFilterCommands(file, other)
    expect(cmds.filter(c => /^filter (channel|rate)/.test(c))).toEqual([])
    expect(cmds).toContain('filter path add A1B2')
    expect(keepClippedLists(file, other).settings.clipped).toBeUndefined()
    const template = parseFilterTemplate(serializeFilterTemplate(
      { id: 'x', name: 'x', description: 'x', author: 'x', minFirmware: 'v1.19.0.1', tags: [] }, node))
    expect(template.errors).toEqual([])
    expect(template.template!.settings.clipped).toEqual(['channels'])
    expect(parseSharedFilterSettings('{"enabled":true,"clipped":["nope",3]}')!.clipped).toBeUndefined()
  })
})

describe('the filter form with a clipped list', () => {
  function setup(start: FilterSettings, share = false) {
    localStorage.setItem('meshcore-lang', 'en')
    let last = start
    function Harness() {
      const [v, setV] = useState(start)
      const set = (n: FilterSettings) => { setV(n); last = n }
      return (
        <LangProvider>
          <FilterSettingsForm value={v} onChange={set} features={ALL_FILTER_FEATURES} />
          {share && <FilterShareControls value={v} onImport={set} />}
        </LangProvider>
      )
    }
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: /paths, senders/i }))
    fireEvent.click(screen.getByRole('button', { name: /per payload type/i }))
    return () => last
  }
  const group = (label: RegExp) => screen.getByText(label, { selector: 'label' }).closest('.field-group') as HTMLElement
  const controls = (el: HTMLElement) => [...el.querySelectorAll('input, button')] as (HTMLInputElement | HTMLButtonElement)[]
  const LABELS: Record<Exclude<FilterListKind, 'forged'>, RegExp> = {
    channels: /^Blocked channels/, whitelist: /^Whitelisted channels/, paths: /^Blocked path prefixes/, watch: /^Watched #channels/,
    senders: /^Sender rules/, texts: /^Text rules/, allows: /^Allow exceptions/, keys: /^Full-key rules/,
  }

  it.each(Object.entries(LABELS) as [Exclude<FilterListKind, 'forged'>, RegExp][])('%s: shows the entries, disabled, with the reason', (kind, label) => {
    setup(clippedNode([kind]))
    const own = group(label)
    expect(own.textContent).toMatch(/1\+\/|2\+\//)
    expect(controls(own).length).toBeGreaterThan(1)
    expect(controls(own).every(x => x.disabled)).toBe(true)
    expect(within(own).getByRole('note').textContent).toMatch(/whole list could not be read.*only.*commands/i)
    for (const [other, l] of Object.entries(LABELS)) {
      if (other !== kind) expect(controls(group(l)).some(x => !x.disabled), other).toBe(true)
    }
    expect(screen.getAllByRole('note')).toHaveLength(1)
  })

  it('takes a rule with a comma', () => {
    const last = setup(defaultFilterSettings())
    const own = group(LABELS.texts)
    fireEvent.change(within(own).getByRole('textbox'), { target: { value: 'x{2,4}' } })
    fireEvent.click(within(own).getByRole('button', { name: /add/i }))
    expect(last().texts).toEqual([{ pattern: 'x{2,4}', secs: 0, prob: 100 }])
  })

  it('locks the made-up hops but not their run', () => {
    const last = setup(clippedNode(['forged']))
    expect(screen.getByLabelText(/hop hashes/i)).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Remove 011E' })).toBeDisabled()
    expect(screen.getByRole('button', { name: /dutch spam generator/i })).toBeDisabled()
    fireEvent.change(screen.getByLabelText(/hops from the start/i), { target: { value: '4' } })
    expect(last().forgedRun).toBe(4)
  })

  it('locks adding a private channel with the watch list', () => {
    setup(clippedNode(['watch']))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'ops' } })
    fireEvent.change(screen.getByLabelText(/^Key \(/), { target: { value: 'a'.repeat(32) } })
    expect(screen.getByRole('button', { name: /add private/i })).toBeDisabled()
  })

  it('shows an unread rate limit as empty and locked, and keeps its hops', () => {
    const start = defaultFilterSettings()
    start.perType[11].rateUnread = true
    const last = setup(start)
    const row = screen.getByText('CONTROL').closest('tr') as HTMLElement
    const [hops, rate, secs, soft] = [...row.querySelectorAll('input')]
    for (const x of [rate, secs, soft]) { expect(x).toBeDisabled(); expect(x.value).toBe('') }
    fireEvent.change(hops, { target: { value: '4' } })
    expect(last().perType[11].hops).toBe(4)
    expect(screen.getByText('MULTIPART').closest('tr')!.querySelectorAll('input:disabled')).toHaveLength(0)
    expect(screen.getByRole('note').textContent).toMatch(/could not send the whole table/i)
  })

  it('disables nothing for complete lists', () => {
    setup(clippedNode([]))
    expect(screen.queryByRole('note')).toBeNull()
    expect(screen.getByRole('button', { name: 'Remove #a' })).toBeEnabled()
  })

  it('imports a shared profile without the clipped list and says so', () => {
    const last = setup(clippedNode(['channels']), true)
    fireEvent.change(screen.getByPlaceholderText(/paste shared settings/i), { target: { value: serializeFilterSettings(profile()) } })
    fireEvent.click(screen.getByRole('button', { name: 'Load' }))
    expect(last().channels).toEqual(['#a', '#b'])
    expect(last().paths).toEqual(['C3'])
    expect(screen.getByRole('status').textContent).toMatch(/skipped.*Blocked channels/i)
    expect(buildFilterCommands(last(), clippedNode(['channels'])).filter(c => c.startsWith('filter channel'))).toEqual([])
  })

  it('shows the skipped list in the template import', () => {
    localStorage.setItem('meshcore-lang', 'en')
    const radio = {
      supported: true, state: 'connected', busy: false,
      radio: { settings: clippedNode(['channels']), features: ALL_FILTER_FEATURES, advertCache: null },
    } as unknown as Parameters<typeof FilterImportPanel>[0]['radio']
    render(<LangProvider><FilterImportPanel target={profile()} radio={radio} importing /></LangProvider>)
    expect(screen.getByRole('status').textContent).toMatch(/skipped.*Blocked channels/i)
    expect(screen.queryByText(/^filter channel/)).toBeNull()
    expect(screen.getByText('filter path add C3')).toBeInTheDocument()
  })
})
