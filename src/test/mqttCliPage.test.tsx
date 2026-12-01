import { describe, it, expect } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MqttCliPage from '../pages/MqttCliPage'
import { LangProvider } from '../hooks/useLang'
import pageSource from '../pages/MqttCliPage.tsx?raw'

describe('MqttCliPage commands', () => {
  const show = () => {
    render(<LangProvider><MemoryRouter><MqttCliPage /></MemoryRouter></LangProvider>)
    return { selects: document.querySelectorAll<HTMLSelectElement>('.slot-select'), text: () => document.body.textContent ?? '' }
  }

  it('starts from the slots the firmware ships with', () => {
    const { selects } = show()
    expect([...selects].map(s => s.value)).toEqual(['dutchmeshcore-1', 'dutchmeshcore-2', 'meshcore-analyzer-eu', 'none', 'none', 'none'])
  })

  it('turns off a default slot that is set to None, and leaves the others alone', () => {
    const { selects, text } = show()
    expect(text()).not.toContain('.preset none')
    fireEvent.change(selects[2], { target: { value: 'none' } })
    expect(text()).toContain('set mqtt3.preset none')
    for (const n of [4, 5, 6]) expect(text()).not.toContain(`set mqtt${n}.preset none`)
  })

  // DutchMeshCore-Observers stores the raw topic, its Inspector asks owners for it, and it ends a
  // feeder session after 5 minutes without a status, which is also the firmware's default interval.
  it('sets what the DMC observer pages use: raw frames and a status every minute', () => {
    const { text } = show()
    expect(text()).toContain('set mqtt.raw on')
    expect(text()).toContain('set mqtt.interval 1')
  })

  it('has no prefill from another page left', () => {
    expect(pageSource).not.toMatch(/prefill|location\.state/)
  })
})
