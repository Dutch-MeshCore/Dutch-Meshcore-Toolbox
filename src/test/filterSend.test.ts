// Sending filter commands: carry on after one without an answer, and check the radio afterwards.
import { describe, it, expect } from 'vitest'
import { checkSent, patternNotes, sendFilterCommands, type SendResult } from '../lib/config/filterSend'
import { ALL_FILTER_FEATURES, defaultFilterSettings, type FilterSettings } from '../lib/config/filterCommands'
import { planSettings } from '../lib/config/filterTemplates'
// @ts-ignore: plain JS module
import { SerialCLI } from '../lib/config/serial-cli.js'

const rule = (pattern: string) => ({ pattern, secs: 0, prob: 100 })
const radio = (answers: Record<string, string | null> = {}) => {
  const got: string[] = []
  const send = async (cmd: string) => {
    got.push(cmd)
    const a = cmd in answers ? answers[cmd] : '> Filter: OK'
    if (a === null) throw new Error(`Command timeout: ${cmd}`)
    return a
  }
  return { got, send }
}
const brief = (r: SendResult[]) => r.map(x => `${x.cmd}: ${x.status}`)

describe('sendFilterCommands', () => {
  it('carries on after a command that gets no answer', async () => {
    const r = radio({ b: null })
    expect(brief(await sendFilterCommands(r.send, ['a', 'b', 'c']))).toEqual(['a: ok', 'b: silent', 'c: ok'])
    expect(r.got).toEqual(['a', 'b', 'c'])
  })

  it('stops when two in a row get no answer, and names what was never sent', async () => {
    const r = radio({ b: null, c: null })
    expect(brief(await sendFilterCommands(r.send, ['a', 'b', 'c', 'd', 'e']))).toEqual(['a: ok', 'b: silent', 'c: silent', 'd: unsent', 'e: unsent'])
    expect(r.got).toEqual(['a', 'b', 'c'])
  })

  it('keeps the answer of a refused command', async () => {
    const r = radio({ a: '> Filter: error <pattern> max 23 chars' })
    expect(await sendFilterCommands(r.send, ['a'])).toEqual([{ cmd: 'a', status: 'refused', reply: '> Filter: error <pattern> max 23 chars' }])
  })

  it('does not switch the whitelist on when one of its channels failed', async () => {
    const r = radio({ 'filter whitelist add #nl': null })
    const out = await sendFilterCommands(r.send, ['filter whitelist add #nl', 'filter whitelist add #be', 'filter whitelist on', 'filter on'])
    expect(brief(out).slice(2)).toEqual(['filter whitelist on: held', 'filter on: ok'])
    expect(r.got).not.toContain('filter whitelist on')
  })

  it('does not start the filter when an exception failed', async () => {
    const r = radio({ 'filter allow add PA1XYZ': 'Failed' })
    const out = await sendFilterCommands(r.send, ['filter allow add PA1XYZ', 'filter dryrun off', 'filter on'])
    expect(brief(out)).toEqual(['filter allow add PA1XYZ: refused', 'filter dryrun off: held', 'filter on: held'])
  })

  it('counts the commands it has dealt with', async () => {
    const seen: number[] = []
    await sendFilterCommands(radio().send, ['a', 'b'], i => seen.push(i))
    expect(seen).toEqual([1, 2])
  })
})

describe('checkSent', () => {
  const target = (): FilterSettings => ({ ...defaultFilterSettings(), enabled: true, malformed: true, texts: [rule('a'), rule('b')] })
  const before = defaultFilterSettings()
  const plan = planSettings(target(), before, ALL_FILTER_FEATURES)
  const ok = plan.send.map((cmd): SendResult => ({ cmd, status: 'ok', reply: '' }))
  const check = (settings: FilterSettings | null, results = ok, dry = false) =>
    checkSent({ target: target(), dry, plan, results, after: settings && { settings, features: ALL_FILTER_FEATURES } })

  it('is complete when the radio has every setting', () => {
    expect(check(target())).toMatchObject({ state: 'complete', problems: [], unverified: [] })
  })

  it('names a rule that is not on the radio, with the answer it gave', () => {
    const results = ok.map(r => (r.cmd === 'filter text add b' ? { ...r, status: 'refused' as const, reply: 'Failed' } : r))
    expect(check({ ...target(), texts: [rule('a')] }, results)).toMatchObject({
      state: 'incomplete', problems: [{ cmd: 'filter text add b', status: 'refused', reply: 'Failed' }],
    })
  })

  it('names only the missing rule, not the ones a retry would move to keep the order', () => {
    const want = { ...target(), texts: [rule('a'), rule('b'), { ...rule('c'), secs: 60 }] }
    const sent = planSettings(want, before, ALL_FILTER_FEATURES)
    const run = (texts: FilterSettings['texts']) => checkSent({
      target: want, dry: false, plan: sent, results: [], after: { settings: { ...want, texts }, features: ALL_FILTER_FEATURES },
    }).problems.map(p => p.cmd)
    expect(run([rule('a'), { ...rule('c'), secs: 60 }])).toEqual(['filter text add b'])
    expect(run([rule('a'), rule('b'), rule('c')])).toEqual(['filter text add c 60'])
    expect(run([...want.texts, rule('old')])).toEqual(['filter text remove old'])
  })

  it('names a setting the radio does not have although it answered well', () => {
    expect(check({ ...target(), malformed: false }).problems).toEqual([{ cmd: 'filter malformed on', status: 'ok', reply: '' }])
  })

  it('does not complain about a command without an answer that did work', () => {
    expect(check(target(), ok.map(r => ({ ...r, status: 'silent' as const }))).state).toBe('complete')
  })

  it('says which list is too long to read back, and then goes by the answers', () => {
    const after: FilterSettings = { ...target(), texts: [rule('a')], clipped: ['texts'] }
    expect(check(after)).toMatchObject({ state: 'complete', problems: [], unverified: ['texts'] })
    const results = ok.map(r => (r.cmd === 'filter text add b' ? { ...r, status: 'refused' as const, reply: 'Failed' } : r))
    expect(check(after, results)).toMatchObject({ state: 'incomplete', problems: [{ cmd: 'filter text add b' }] })
  })

  it('cannot tell when the radio did not answer afterwards', () => {
    const results = ok.map((r, i) => (i === 0 ? { ...r, status: 'silent' as const } : r))
    expect(check(null, results)).toMatchObject({ state: 'unknown', problems: [{ cmd: ok[0].cmd }] })
  })

  it('expects dry-run to be on after a dry run first', () => {
    expect(check({ ...target(), dryrun: true }, ok, true).state).toBe('complete')
    expect(check(target(), ok, true).problems.map(p => p.cmd)).toEqual(['filter dryrun on'])
  })
})

describe('patternNotes', () => {
  const s: FilterSettings = { ...defaultFilterSettings(), senders: [rule('Bot[0-9]'), rule('x'.repeat(16))], texts: [rule('y'.repeat(23)), rule('koop\\snu')] }

  it('names the patterns older firmware takes as plain text', () => {
    expect(patternNotes(s, { ...ALL_FILTER_FEATURES, allow: false }).plain).toEqual(['Bot[0-9]', 'koop\\snu'])
    expect(patternNotes(s, ALL_FILTER_FEATURES).plain).toEqual([])
    expect(patternNotes(s, { ...ALL_FILTER_FEATURES, allow: false, lite: true }).plain).toEqual([])
  })

  it('names the patterns only the newest firmware has room for', () => {
    expect(patternNotes(s, ALL_FILTER_FEATURES).long).toEqual(['x'.repeat(16)])
  })
})

describe('SerialCLI after a command without an answer', () => {
  it('does not take a late answer for the answer of the next command', async () => {
    const cli = new SerialCLI(false)
    cli.port = {}
    cli.writer = { write: async () => {} }
    cli.responseTimeout = 20
    await expect(cli.sendCommand('filter a')).rejects.toThrow(/timeout/)
    cli.responseTimeout = 2000
    const next = cli.sendCommand('filter b')
    cli.processIncomingData('filter a\r\n  -> late answer\r\n')
    cli.processIncomingData('filter b\r\n  -> answer b\r\n')
    await expect(next).resolves.toBe('answer b')
  })
})
