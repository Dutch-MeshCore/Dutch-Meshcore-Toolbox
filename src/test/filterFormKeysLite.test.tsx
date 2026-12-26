import { useState } from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import FilterSettingsForm from '../components/config/FilterSettingsForm'
import {
  ALL_FILTER_FEATURES, defaultFilterSettings, type FilterFeatures, type FilterSettings,
} from '../lib/config/filterCommands'
import { LangProvider } from '../hooks/useLang'

function Harness({ features, seen }: { features?: FilterFeatures; seen: (s: FilterSettings) => void }) {
  const [v, setV] = useState(defaultFilterSettings())
  return (
    <LangProvider>
      <FilterSettingsForm value={v} onChange={n => { setV(n); seen(n) }} features={features} />
    </LangProvider>
  )
}

function setup(features?: FilterFeatures) {
  localStorage.setItem('meshcore-lang', 'en')
  let last = defaultFilterSettings()
  render(<Harness features={features} seen={s => { last = s }} />)
  return () => last
}

// What readFilterFromDevice reports for a wio-e5 on dmc-dev 26f5c08e.
const LITE: FilterFeatures = {
  ...ALL_FILTER_FEATURES,
  flow: false, whitelist: false, whitelistLimit: false, unscoped: false, watch: false, allow: false,
  pathFirst: false, key: false, guard: false, air: false, forged: false, lite: true,
}

describe('FilterSettingsForm on current firmware', () => {
  it('edits the whitelist limit, path first, sweep and key rules', () => {
    const last = setup()
    fireEvent.change(screen.getByLabelText(/daily limit for unlisted/i), { target: { value: '20' } })
    fireEvent.change(screen.getByLabelText(/daily check/i), { target: { value: '4' } })
    fireEvent.change(screen.getByLabelText(/login sweep/i), { target: { value: '4' } })
    expect(last().whitelistLimit).toBe(20)
    expect(last().whitelistLimitHour).toBe(4)
    expect(last().flow.sweepTargets).toBe(4)

    fireEvent.click(screen.getByRole('button', { name: /paths, senders/i }))
    expect(screen.getByText(/blocked path prefixes \(0\/16\)/i)).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/match the path prefixes/i), { target: { value: '2' } })
    expect(last().pathFirst).toBe(2)

    const key = screen.getByLabelText(/key prefix/i)
    fireEvent.change(key, { target: { value: 'abc' } })
    fireEvent.keyDown(key, { key: 'Enter' })
    expect(last().keyRules).toEqual([])
    fireEvent.change(key, { target: { value: 'a1b2c3d4' } })
    fireEvent.keyDown(key, { key: 'Enter' })
    expect(last().keyRules).toEqual([{ prefix: 'A1B2C3D4', secs: 0 }])
    fireEvent.change(screen.getByLabelText(/A1B2C3D4 throttle/i), { target: { value: '600' } })
    expect(last().keyRules).toEqual([{ prefix: 'A1B2C3D4', secs: 600 }])
  })
})

describe('FilterSettingsForm on an STM32 lite board', () => {
  it('says what the board leaves out and shows no controls for it', () => {
    setup(LITE)
    expect(screen.getByRole('note').textContent).toMatch(/small-flash \(STM32\) build/)
    expect(screen.queryByLabelText(/channel whitelist/i)).toBeNull()
    expect(screen.queryByLabelText(/per-flow limits/i)).toBeNull()
    expect(screen.queryByLabelText(/advert time check/i)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /paths, senders/i }))
    expect(screen.getByText(/blocked path prefixes \(0\/16\)/i)).toBeTruthy()
    expect(screen.queryByLabelText(/match the path prefixes/i)).toBeNull()
    expect(screen.queryByLabelText(/key prefix/i)).toBeNull()
    expect(screen.queryByText(/followed #channels|watched/i)).toBeNull()
    expect(screen.queryByRole('button', { name: /add private channel/i })).toBeNull()
    // the sender and text rules stay
    expect(screen.getByText(/sender rules/i)).toBeTruthy()
  })

  it('shows no lite note on other boards', () => {
    setup()
    expect(screen.queryByRole('note')).toBeNull()
  })
})
