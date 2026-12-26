import { useState } from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import FilterSettingsForm from '../components/config/FilterSettingsForm'
import {
  ALL_FILTER_FEATURES, COMPANION_FILTER_FEATURES, FILTER_FORGED_MAX, FORGED_HOPS_NL, defaultFilterSettings,
  cloneFilterSettings, buildFilterCommands, readFilterFromDevice, parseSharedFilterSettings, serializeFilterSettings,
  parseFilterForged, parseFilterForgedRun, splitForgedHops, type FilterFeatures, type FilterSettings,
} from '../lib/config/filterCommands'
import { LangProvider } from '../hooks/useLang'

// Reply strings as ForgedHops.h and Filter.cpp on dmc-dev print them (MeshCore PR #163).
const HELP = '> filter forged [ list [from] | clear | add <hash,hash,...> | remove <hash,...> | run <2-8> ]'
const ABSENT = '> Filter: forged not supported on this board'
const hex = (n: number) => n.toString(16).toUpperCase().padStart(4, '0')

const BASE: Record<string, string> = {
  'filter': '> Filter on: Blocked [ Hops: 0 | Rate: 0 | Channel: 0 | Hash: 0 | Malformed: 0 ]',
  'filter stats': '> filter stats [top|air|<topic>]\n> topics: filter help [limits|route|channels|content]',
  'filter help': '> filter [help|on|off|reset|dryrun|types|count|stats]\n> filter help [limits|route|channels|content]',
  'filter help route': '> filter [path|loop|hash|key|forged]\n> filter stats [path|loop|hash|key|forged]',
  'filter forged list': '011E,01C8,more: 3',
  'filter forged list 3': '0490,011E8D',
  'filter forged run': '> Filter: forged run 4',
}

async function read(replies: Record<string, string>) {
  const sent: string[] = []
  const r = await readFilterFromDevice(async cmd => {
    sent.push(cmd)
    return replies[cmd] ?? '> Filter: command error'
  })
  return { r: r!, sent }
}

describe('filter forged replies (#163)', () => {
  it('parses a page of the list', () => {
    expect(parseFilterForged('011E,01C8,011E8D')).toEqual(['011E', '01C8', '011E8D'])
    expect(parseFilterForged('> 011E,01C8,more: 128')).toEqual(['011E', '01C8'])
    expect(parseFilterForged('None')).toEqual([])
    expect(parseFilterForged(HELP)).toBeNull()
    expect(parseFilterForged(ABSENT)).toBeNull()
    expect(parseFilterForged('> Filter: command error')).toBeNull()
  })

  it('parses the run', () => {
    expect(parseFilterForgedRun('> Filter: forged run 3')).toBe(3)
    expect(parseFilterForgedRun('> Filter: error forged run is 2-8')).toBeNull()
    expect(parseFilterForgedRun(ABSENT)).toBeNull()
  })

  it('takes hashes as people paste them', () => {
    expect(splitForgedHops('011e, 01c8 0490\n011E8D,011e')).toEqual({ hops: ['011E', '01C8', '0490', '011E8D'], bad: [] })
    expect(splitForgedHops('011e,5a,xyz1').bad).toEqual(['5a', 'xyz1'])
    expect(splitForgedHops('  ')).toEqual({ hops: [], bad: [] })
  })
})

describe('the list for the Dutch spam generator', () => {
  it('is the 52 hashes of the manual, without the two that real routes use', () => {
    expect(FORGED_HOPS_NL).toHaveLength(52)
    expect(new Set(FORGED_HOPS_NL).size).toBe(52)
    expect(FORGED_HOPS_NL.every(h => /^[0-9A-F]{4}$/.test(h))).toBe(true)
    expect(FORGED_HOPS_NL).not.toContain('6ED2')
    expect(FORGED_HOPS_NL).not.toContain('9DF4')
  })
})

describe('filter forged commands', () => {
  it('sets the run, then removes, then adds', () => {
    const base = defaultFilterSettings()
    base.forgedHops = ['011E', '01C8']
    const next = cloneFilterSettings(base)
    next.forgedHops = ['01C8', '0490', '011E8D']
    next.forgedRun = 4
    expect(buildFilterCommands(next, base)).toEqual([
      'filter forged run 4', 'filter forged remove 011E', 'filter forged add 0490,011E8D',
    ])
    const empty = cloneFilterSettings(base)
    empty.forgedHops = []
    expect(buildFilterCommands(empty, base)).toEqual(['filter forged clear'])
    const reordered = cloneFilterSettings(base)
    reordered.forgedHops = ['01C8', '011E']
    expect(buildFilterCommands(reordered, base)).toEqual([])
  })

  it('splits a long list so every command fits the 160-byte buffer', () => {
    const next = defaultFilterSettings()
    next.forgedHops = Array.from({ length: FILTER_FORGED_MAX }, (_, i) => `${hex(i)}AA`)
    const cmds = buildFilterCommands(next, defaultFilterSettings())
    expect(Math.max(...cmds.map(c => c.length))).toBeLessThan(158)
    expect(cmds.flatMap(c => c.replace('filter forged add ', '').split(','))).toEqual(next.forgedHops)
    expect(buildFilterCommands(defaultFilterSettings(), next)).toEqual(['filter forged clear'])
  })

  it('sends nothing without the feature', () => {
    const next = defaultFilterSettings()
    next.forgedHops = ['011E']
    next.forgedRun = 4
    expect(buildFilterCommands(next, defaultFilterSettings(), { ...ALL_FILTER_FEATURES, forged: false })).toEqual([])
    expect(buildFilterCommands(next, defaultFilterSettings(), COMPANION_FILTER_FEATURES)).toEqual([])
  })
})

describe('filter forged detection', () => {
  it('reads every page and the run', async () => {
    const { r } = await read(BASE)
    expect(r.features.forged).toBe(true)
    expect(r.settings.forgedHops).toEqual(['011E', '01C8', '0490', '011E8D'])
    expect(r.settings.forgedRun).toBe(4)
  })

  it('knows an empty list from a missing rule', async () => {
    const empty = await read({ ...BASE, 'filter forged list': 'None' })
    expect(empty.r.features.forged).toBe(true)
    expect(empty.r.settings.forgedHops).toEqual([])
    const old = await read({ ...BASE, 'filter help route': '> filter [path|loop|hash|key]\n> filter stats [path|loop|hash|key]' })
    expect(old.r.features.forged).toBe(false)
    expect(old.sent.filter(c => c.startsWith('filter forged'))).toEqual([])
  })

  it('does not call the list readable when a page is lost', async () => {
    const { r } = await read({ ...BASE, 'filter forged list 3': '' })
    expect(r.features.forged).toBe(false)
  })
})

describe('filter forged in shared files', () => {
  it('round-trips, cleans, and is empty in older files', () => {
    const s = defaultFilterSettings()
    s.forgedHops = ['011E', '011E8D']
    s.forgedRun = 5
    const back = parseSharedFilterSettings(serializeFilterSettings(s))!
    expect([back.forgedHops, back.forgedRun]).toEqual([['011E', '011E8D'], 5])
    const bad = parseSharedFilterSettings(JSON.stringify({ enabled: true, forgedHops: ['011e', '011E', '5A', 7], forgedRun: 1 }))!
    expect([bad.forgedHops, bad.forgedRun]).toEqual([['011E'], 2])
    const old = parseSharedFilterSettings(JSON.stringify({ enabled: true }))!
    expect([old.forgedHops, old.forgedRun]).toEqual([[], 3])
  })
})

describe('filter forged in the form', () => {
  function setup(features?: FilterFeatures) {
    localStorage.setItem('meshcore-lang', 'en')
    let last = defaultFilterSettings()
    function Harness() {
      const [v, setV] = useState<FilterSettings>(defaultFilterSettings())
      return (
        <LangProvider>
          <FilterSettingsForm value={v} onChange={n => { setV(n); last = n }} features={features} />
        </LangProvider>
      )
    }
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: /paths, senders/i }))
    return () => last
  }

  it('adds a pasted list, and nothing when one hash is wrong', () => {
    const last = setup()
    const input = screen.getByLabelText(/hop hashes/i)
    fireEvent.change(input, { target: { value: '011e,5a' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(last().forgedHops).toEqual([])
    expect(screen.getByRole('alert').textContent).toMatch(/5a/)
    fireEvent.change(input, { target: { value: '011e, 01c8' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(last().forgedHops).toEqual(['011E', '01C8'])
    fireEvent.click(screen.getByRole('button', { name: 'Remove 011E' }))
    expect(last().forgedHops).toEqual(['01C8'])
    fireEvent.change(screen.getByLabelText(/hops from the start/i), { target: { value: '4' } })
    expect(last().forgedRun).toBe(4)
  })

  it('fills in the Dutch list once', () => {
    const last = setup()
    const b = screen.getByRole('button', { name: /dutch spam generator/i })
    fireEvent.click(b)
    expect(last().forgedHops).toEqual([...FORGED_HOPS_NL])
    expect((b as HTMLButtonElement).disabled).toBe(true)
  })

  it('is hidden on firmware without it', () => {
    setup({ ...ALL_FILTER_FEATURES, forged: false })
    expect(screen.queryByLabelText(/hop hashes/i)).toBeNull()
  })
})
