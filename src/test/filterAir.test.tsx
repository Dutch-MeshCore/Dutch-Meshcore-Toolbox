import { useState } from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import FilterSettingsForm from '../components/config/FilterSettingsForm'
import {
  ALL_FILTER_FEATURES, COMPANION_FILTER_FEATURES, defaultFilterSettings, cloneFilterSettings, buildFilterCommands,
  readFilterFromDevice, parseSharedFilterSettings, serializeFilterSettings, parseFilterAirLimit, parseFilterAir,
  type AirMeter, type FilterFeatures, type FilterSettings,
} from '../lib/config/filterCommands'
import { LangProvider } from '../hooks/useLang'

// Reply strings as Filter.cpp on dmc-dev prints them since MeshCore PR #169.
const AIR = '> Air: limit 10%, gate off\nA1B2 11.4% over, C3D4 4.1%, 0E1F 0.6%'
const AIR_ON = '> Air: limit 25%, gate on\nA1B2 11.4%'
const AIR_EMPTY = '> Air: limit none, gate on\nno neighbours heard'
const ABSENT = '> Filter: air not supported on this board'
// `filter stats air`, the airtime the whole filter saved: an older, unrelated topic.
const SAVED = '> Filter: no airtime saved yet'

const BASE: Record<string, string> = {
  'filter': '> Filter on: Blocked [ Hops: 0 | Rate: 0 | Channel: 0 | Hash: 0 | Malformed: 0 ]',
  'filter stats': '> filter stats [top|air|<topic>]\n> topics: filter help [limits|route|channels|content]',
  'filter help': '> filter [help|on|off|reset|dryrun|types|count|stats]\n> filter help [limits|route|channels|content]',
  'filter help limits': '> filter [hops|rate|snr|age|advert|multipart|flow|air]\n> filter stats [hops|rate|snr|age|advert|unscoped|multipart|flow|sweep|dead]',
  'filter air': AIR,
  'filter air limit': '> Filter: air limit auto (10%)',
}

async function read(replies: Record<string, string>) {
  const sent: string[] = []
  const r = await readFilterFromDevice(async cmd => {
    sent.push(cmd)
    return replies[cmd] ?? '> Filter: command error'
  })
  return { r: r!, sent }
}

describe('filter air replies (#169)', () => {
  it('parses the limit: 0 is auto', () => {
    expect(parseFilterAirLimit('> Filter: air limit auto (10%)')).toBe(0)
    expect(parseFilterAirLimit('> Filter: air limit auto (0.1%)')).toBe(0)
    expect(parseFilterAirLimit('> Filter: air limit auto (none)')).toBe(0)
    expect(parseFilterAirLimit('> Filter: air limit 25%')).toBe(25)
    expect(parseFilterAirLimit('> Filter: error air limit is auto or 1-100')).toBeNull()
    expect(parseFilterAirLimit(ABSENT)).toBeNull()
  })

  it('parses the meter', () => {
    expect(parseFilterAir(AIR)).toEqual({
      gate: false, limit: '10%',
      neighbours: [
        { id: 'A1B2', percent: 11.4, over: true },
        { id: 'C3D4', percent: 4.1, over: false },
        { id: '0E1F', percent: 0.6, over: false },
      ],
    })
    expect(parseFilterAir(AIR_ON)!.gate).toBe(true)
    expect(parseFilterAir(AIR_EMPTY)).toEqual({ gate: true, limit: null, neighbours: [] })
    expect(parseFilterAir(SAVED)).toBeNull()
    expect(parseFilterAir(ABSENT)).toBeNull()
  })
})

describe('filter air commands', () => {
  it('sets the limit before the gate', () => {
    const next = defaultFilterSettings()
    next.airGate = true
    next.airLimit = 25
    expect(buildFilterCommands(next, defaultFilterSettings())).toEqual(['filter air limit 25', 'filter air gate on'])
    const off = cloneFilterSettings(next)
    off.airGate = false
    off.airLimit = 0
    expect(buildFilterCommands(off, next)).toEqual(['filter air limit auto', 'filter air gate off'])
    expect(buildFilterCommands(cloneFilterSettings(next), next)).toEqual([])
  })

  it('sends nothing without the feature', () => {
    const next = defaultFilterSettings()
    next.airGate = true
    expect(buildFilterCommands(next, defaultFilterSettings(), { ...ALL_FILTER_FEATURES, air: false })).toEqual([])
    expect(buildFilterCommands(next, defaultFilterSettings(), COMPANION_FILTER_FEATURES)).toEqual([])
  })
})

describe('filter air detection', () => {
  it('reads the gate, the limit and the meter', async () => {
    const { r } = await read({ ...BASE, 'filter air': AIR_ON, 'filter air limit': '> Filter: air limit 25%' })
    expect(r.features.air).toBe(true)
    expect(r.settings.airGate).toBe(true)
    expect(r.settings.airLimit).toBe(25)
    expect(r.airMeter!.neighbours).toHaveLength(1)
  })

  it('is not fooled by the older `air` stats topic', async () => {
    const grouped = await read({ ...BASE, 'filter help limits': '> filter [hops|rate|snr]\n> filter stats [hops|rate|snr]' })
    const flat = await read({ ...BASE, 'filter stats': '> filter stats [ hops | rate | hash | channel | malformed | top | air ]' })
    for (const { r, sent } of [grouped, flat]) {
      expect(sent.filter(c => c.startsWith('filter air'))).toEqual([])
      expect(r.features.air).toBe(false)
      expect(r.airMeter).toBeNull()
      expect(r.settings.airGate).toBe(false)
    }
  })
})

describe('filter air in shared files', () => {
  it('round-trips, clamps, and is off in older files', () => {
    const s = defaultFilterSettings()
    s.airGate = true
    s.airLimit = 25
    const back = parseSharedFilterSettings(serializeFilterSettings(s))!
    expect([back.airGate, back.airLimit]).toEqual([true, 25])
    expect(parseSharedFilterSettings(JSON.stringify({ enabled: true, airLimit: 400 }))!.airLimit).toBe(100)
    const old = parseSharedFilterSettings(JSON.stringify({ enabled: true }))!
    expect([old.airGate, old.airLimit]).toEqual([false, 0])
  })
})

describe('filter air in the form', () => {
  function setup(features?: FilterFeatures, airMeter?: AirMeter | null) {
    localStorage.setItem('meshcore-lang', 'en')
    let last = defaultFilterSettings()
    function Harness() {
      const [v, setV] = useState<FilterSettings>(defaultFilterSettings())
      return (
        <LangProvider>
          <FilterSettingsForm value={v} onChange={n => { setV(n); last = n }} features={features} airMeter={airMeter} />
        </LangProvider>
      )
    }
    render(<Harness />)
    return () => last
  }

  it('edits the gate and the limit', () => {
    const last = setup()
    fireEvent.click(screen.getByLabelText(/airtime gate/i))
    fireEvent.change(screen.getByLabelText(/^airtime limit/i), { target: { value: '25' } })
    expect([last().airGate, last().airLimit]).toEqual([true, 25])
  })

  it('shows the neighbours and which are over', () => {
    setup(undefined, parseFilterAir(AIR))
    expect(screen.getByText(/A1B2 11\.4% \(over\), C3D4 4\.1%, 0E1F 0\.6%/)).toBeTruthy()
  })

  it('warns when the gate has no limit to go by', () => {
    setup(undefined, parseFilterAir(AIR_EMPTY))
    expect(screen.queryByText(/no legal limit/i)).toBeNull()
    fireEvent.click(screen.getByLabelText(/airtime gate/i))
    expect(screen.getByText(/no legal limit/i)).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/^airtime limit/i), { target: { value: '10' } })
    expect(screen.queryByText(/no legal limit/i)).toBeNull()
  })

  it('is hidden on firmware without it', () => {
    setup({ ...ALL_FILTER_FEATURES, air: false })
    expect(screen.queryByLabelText(/airtime gate/i)).toBeNull()
  })
})
