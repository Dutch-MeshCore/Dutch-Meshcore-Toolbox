import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MqttCliPage from '../pages/MqttCliPage'
import { LangProvider } from '../hooks/useLang'
import pageSource from '../pages/MqttCliPage.tsx?raw'
import { MQTT_PRESETS, PRESET_CREDENTIALS } from '../lib/config/mqttCommands'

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

  it('offers every firmware preset, between none and custom', () => {
    const { selects } = show()
    expect([...selects[0].options].map(o => o.value)).toEqual(['none', ...MQTT_PRESETS, 'custom'])
  })

  it('asks for the credentials a preset needs and sets them', () => {
    const [id, keys] = Object.entries(PRESET_CREDENTIALS)[0]
    const { selects, text } = show()
    fireEvent.change(selects[3], { target: { value: id } })
    expect(text()).toContain(`set mqtt4.preset ${id}`)
    for (const key of keys) expect(text()).toContain(`set mqtt4.${key} <${key}>`)
    const field = document.getElementById(`slot-${keys[0]}-3`) as HTMLInputElement
    fireEvent.change(field, { target: { value: 'secret1' } })
    expect(text()).toContain(`set mqtt4.${keys[0]} secret1`)
  })

  it('builds the commands for a broker of your own', () => {
    const { selects, text } = show()
    fireEvent.change(selects[3], { target: { value: 'custom' } })
    fireEvent.change(document.getElementById('slot-server-3')!, { target: { value: 'wss://my-broker.example.com:443/mqtt' } })
    fireEvent.click(document.getElementById('slot-auth-jwt-3')!)
    expect(text()).toContain('set mqtt4.preset custom')
    expect(text()).toContain('set mqtt4.server wss://my-broker.example.com:443/mqtt')
    expect(text()).toContain('set mqtt4.port 443')
    expect(text()).toContain('set mqtt4.audience my-broker.example.com')
  })

  const lines = () => [...document.querySelectorAll('.cmd-line code')].map(x => x.textContent ?? '')

  it('links to the flasher that has the MQTT firmware', () => {
    show()
    expect(document.querySelector('a.quick-link[href="/flasher"]')).not.toBeNull()
    expect(document.querySelector('a[href*="flasher.meshcore.io"]')).toBeNull()
  })

  // The firmware keeps XXX but treats it as not set, and it would replace a good code on the node.
  it('leaves the airport out of Copy all until one is chosen', () => {
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const { text } = show()
    expect(text()).not.toContain('XXX')
    fireEvent.click(screen.getByRole('button', { name: /copy all|alles kopiëren/i }))
    const copied = (writeText.mock.calls[0] as unknown as string[])[0]
    expect(copied).toContain('set mqtt1.preset dutchmeshcore-1')
    expect(copied).not.toMatch(/mqtt\.iata|</)
    fireEvent.change(document.getElementById('iataselect')!, { target: { value: 'AMS' } })
    expect(lines()).toContain('set mqtt.iata AMS')
  })

  // ObserverCLI.cpp refuses a preset that is still in another slot.
  it('frees a slot before its preset goes to another one', () => {
    const { selects } = show()
    fireEvent.change(selects[0], { target: { value: 'dutchmeshcore-2' } })
    fireEvent.change(selects[1], { target: { value: 'dutchmeshcore-1' } })
    const presets = lines().filter(l => l.includes('.preset '))
    expect(presets).toEqual([
      'set mqtt1.preset none', 'set mqtt2.preset none',
      'set mqtt1.preset dutchmeshcore-2', 'set mqtt2.preset dutchmeshcore-1', 'set mqtt3.preset meshcore-analyzer-eu',
    ])
  })

  it('does not copy a preset that is in two slots', () => {
    const { selects } = show()
    fireEvent.change(selects[3], { target: { value: 'dutchmeshcore-1' } })
    expect(screen.getByRole('alert').textContent).toContain('dutchmeshcore-1')
    expect(screen.getByRole('button', { name: /copy all|alles kopiëren/i })).toBeDisabled()
  })

  it('follows the address while it is typed, and keeps a port of your own', () => {
    const { selects } = show()
    fireEvent.change(selects[3], { target: { value: 'custom' } })
    fireEvent.click(document.getElementById('slot-auth-jwt-3')!)
    const server = document.getElementById('slot-server-3')!
    for (const v of ['mqtts://m', 'mqtts://my', 'mqtts://my.broker.nl']) fireEvent.change(server, { target: { value: v } })
    expect(lines()).toContain('set mqtt4.audience my.broker.nl')
    expect(lines()).toContain('set mqtt4.port 8883')
    fireEvent.change(document.getElementById('slot-port-3')!, { target: { value: '9999' } })
    fireEvent.change(server, { target: { value: 'wss://my.broker.nl' } })
    expect(lines()).toContain('set mqtt4.port 9999')
  })

  it('has no prefill from another page left', () => {
    expect(pageSource).not.toMatch(/prefill|location\.state/)
  })
})
