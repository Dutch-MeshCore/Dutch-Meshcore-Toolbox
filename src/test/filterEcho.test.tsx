// `filter echo` of the DMC companion (MeshCore PR #227), with the replies of its CompanionFilter.cpp.
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  ALL_FILTER_FEATURES, COMPANION_FILTER_FEATURES, buildFilterCommands, cloneFilterSettings, defaultFilterSettings,
  parseFilterEcho, parseSharedFilterSettings, readFilterFromDevice, serializeFilterSettings, type FilterFeatures,
} from '../lib/config/filterCommands'
import { SETTINGS_FIELDS, serializeFilterTemplate } from '../lib/config/filterTemplates'
import { FIRMWARE_VARIANTS, localizedDesc } from '../lib/cli/firmwareRegistry'
import FilterSettingsForm from '../components/config/FilterSettingsForm'
import FilterGuidePage from '../pages/FilterGuidePage'

const withEcho = (echoMins: number) => ({ ...defaultFilterSettings(), echoMins })

describe('filter echo', () => {
  it('reads the replies', () => {
    expect(parseFilterEcho('> Echo: max 60m, hidden 12')).toBe(60)
    expect(parseFilterEcho('> Filter: echo off')).toBe(0)
    expect(parseFilterEcho('> Filter: command error')).toBeNull()
    expect(parseFilterEcho('')).toBeNull()
  })

  it('sends it to a companion only', () => {
    expect(buildFilterCommands(withEcho(30), defaultFilterSettings(), COMPANION_FILTER_FEATURES)).toEqual(['filter echo 30'])
    expect(buildFilterCommands(defaultFilterSettings(), withEcho(30), COMPANION_FILTER_FEATURES)).toEqual(['filter echo off'])
    expect(buildFilterCommands(withEcho(30), defaultFilterSettings(), ALL_FILTER_FEATURES)).toEqual([])
  })

  it('is not offered by companion firmware without it', async () => {
    const out = await readFilterFromDevice(async cmd => cmd === 'filter'
      ? '> Filter on: Hidden [ Malformed: 0 | Age: 0 | Path: 0 | Sender: 0 | Text: 0 ]' : '> Filter: command error')
    expect(out!.features.echo).toBe(false)
    expect(buildFilterCommands({ ...out!.settings, echoMins: 30 }, out!.settings, out!.features)).toEqual([])
  })

  it('survives a copy and a shared file, within the firmware range', () => {
    expect(cloneFilterSettings(withEcho(30)).echoMins).toBe(30)
    expect(parseSharedFilterSettings(serializeFilterSettings(withEcho(30)))!.echoMins).toBe(30)
    expect(parseSharedFilterSettings(serializeFilterSettings(withEcho(9999)))!.echoMins).toBe(1440)
  })

  it('stays out of templates: everyone switches it on for themselves', () => {
    expect(SETTINGS_FIELDS).not.toContain('echoMins')
    const file = serializeFilterTemplate(
      { id: 'x', name: 'x', description: 'x', author: 'x', minFirmware: 'v1.19.0.1-dev', tags: [] }, withEcho(30))
    expect(file).not.toContain('echoMins')
  })

  it('is listed for every companion with the filter, with both warnings', () => {
    const find = (v: string) => FIRMWARE_VARIANTS[v].commands.find(c => c.cmd === 'filter echo ')
    for (const v of Object.keys(FIRMWARE_VARIANTS)) expect(!!find(v), v).toBe(['dmc-companion', 'dmc-comp-obs', 'meshcomod'].includes(v))
    expect(localizedDesc(find('dmc-companion')!, 'en')).toMatch(/only you, not the mesh.*Risk/)
    expect(localizedDesc(find('dmc-companion')!, 'nl')).toMatch(/alleen jou, niet de mesh.*Risico/)
    expect(localizedDesc(find('dmc-companion')!, 'de')).toMatch(/nur dir, nicht dem Mesh.*Risiko/)
  })
})

describe('filter echo on the pages', () => {
  beforeEach(() => localStorage.setItem('lang', 'en'))

  function setup(features: FilterFeatures) {
    function Form() {
      const [v, set] = useState(defaultFilterSettings)
      return <><FilterSettingsForm value={v} onChange={set} features={features} /><output>{v.echoMins}</output></>
    }
    return render(<MemoryRouter><Form /></MemoryRouter>)
  }

  it('shows the field with the warnings, also before it is on', () => {
    const { container } = setup(COMPANION_FILTER_FEATURES)
    const input = container.querySelector('#filter-echo-mins')!
    expect(container.querySelectorAll('.note.warn strong')).toHaveLength(2)
    fireEvent.change(input, { target: { value: '5000' } })
    expect(container.querySelector('output')!.textContent).toBe('1440')
  })

  it('is not there for a repeater', () => {
    const { container } = setup(ALL_FILTER_FEATURES)
    expect(container.querySelector('#filter-echo-mins')).toBeNull()
  })

  it('warns in the guide too', () => {
    const { container } = render(<MemoryRouter><FilterGuidePage /></MemoryRouter>)
    expect(container.querySelectorAll('.note.warn strong')).toHaveLength(2)
    expect(screen.getAllByText(/filter echo/).length).toBeGreaterThan(0)
  })
})
