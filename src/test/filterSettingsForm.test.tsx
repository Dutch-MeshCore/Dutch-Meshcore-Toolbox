import { useState } from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import FilterSettingsForm from '../components/config/FilterSettingsForm'
import {
  ALL_FILTER_FEATURES, defaultFilterSettings, type FilterFeatures, type FilterSettings,
} from '../lib/config/filterCommands'
import { LangProvider } from '../hooks/useLang'

function Harness({ start, features, seen }: {
  start: FilterSettings
  features?: FilterFeatures
  seen: (s: FilterSettings) => void
}) {
  const [v, setV] = useState(start)
  return (
    <LangProvider>
      <FilterSettingsForm value={v} onChange={n => { setV(n); seen(n) }} features={features} />
    </LangProvider>
  )
}

function setup(features?: FilterFeatures) {
  localStorage.setItem('meshcore-lang', 'en')
  const start = defaultFilterSettings()
  start.channels = ['#nl', '#bot']
  start.hashOnly = ['#bot']
  let last = start
  render(<Harness start={start} features={features} seen={s => { last = s }} />)
  return () => last
}

const toggles = () => screen.queryAllByRole('button').filter(b => b.hasAttribute('aria-pressed'))

describe('FilterSettingsForm hash-only channels', () => {
  it('shows and switches the mode per channel', () => {
    const last = setup()
    expect(toggles().map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'true'])
    fireEvent.click(toggles()[0])
    expect(last().hashOnly.sort()).toEqual(['#bot', '#nl'])
    fireEvent.click(toggles()[1])
    expect(last().hashOnly).toEqual(['#nl'])
  })

  it('forgets the mode of a removed channel', () => {
    const last = setup()
    const chip = screen.getByText('#bot').closest('.filter-channel-chip') as HTMLElement
    fireEvent.click(chip.querySelector('.chip-remove') as HTMLElement)
    expect(last().channels).toEqual(['#nl'])
    expect(last().hashOnly).toEqual([])
  })

  it('hides the switch on firmware without it', () => {
    setup({ ...ALL_FILTER_FEATURES, channelHash: false })
    expect(toggles()).toEqual([])
  })

  it('refuses a channel name the firmware would refuse', () => {
    const last = setup()
    const box = document.querySelector('.filter-channel-add input') as HTMLInputElement
    fireEvent.change(box, { target: { value: '#' + 'a'.repeat(31) } })
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(last().channels).toEqual(['#nl', '#bot'])
    fireEvent.change(box, { target: { value: '#' + 'a'.repeat(30) } })
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(last().channels).toHaveLength(3)
  })
})
