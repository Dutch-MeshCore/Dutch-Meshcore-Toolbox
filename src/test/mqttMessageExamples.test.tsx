import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MqttMessageExamples from '../components/mqtt/MqttMessageExamples'
import { copyBlocks } from '../locales'
import { MQTT_EXAMPLES } from '../data/mqttMessages'

const types = (fw: keyof typeof MQTT_EXAMPLES) => MQTT_EXAMPLES[fw].map(e => e.type)

describe('MQTT message examples', () => {
  it('lists the topics each observer firmware publishes', () => {
    expect(types('repeater')).toEqual(['status', 'packets', 'raw', 'neighbors', 'filter', 'config'])
    expect(types('roomServer')).toEqual(['status', 'packets', 'raw', 'neighbors'])
    expect(types('companion')).toEqual(['status', 'packets', 'raw'])
  })

  it('carries the fields of 4 December in the filter and config payloads', () => {
    const filter = MQTT_EXAMPLES.repeater.find(e => e.type === 'filter')!.payload as Record<string, any>
    expect(filter.totals.snr).toBeTypeOf('number')
    expect(filter.totals.allow).toBeTypeOf('number')
    expect(filter.snr.min_db).toBe(-7.5)
    expect(filter.watch_private).toEqual(['ops'])
    for (const block of ['clock_mesh', 'radio2', 'fleet', 'battery_gate']) expect(filter[block]).toBeTypeOf('object')
    const config = MQTT_EXAMPLES.repeater.find(e => e.type === 'config')!.payload as Record<string, any>
    expect(config.radio.rxps).toBe(2)
    expect(config.power).toMatchObject({ cpu_freq: 0, cpu_mhz: 240 })
    for (const block of ['clock_mesh', 'radio2', 'fleet', 'battery_gate']) expect(config[block]).toBeTypeOf('object')
  })

  it('carries the filter keys of observer PR #148', () => {
    const f = MQTT_EXAMPLES.repeater.find(e => e.type === 'filter')!.payload as Record<string, any>
    for (const k of ['loop', 'whitelist', 'unscoped', 'multipart', 'advert_time', 'flow', 'key', 'sweep', 'dead']) {
      expect(f.totals[k], k).toBeTypeOf('number')
    }
    expect(f.totals.advert_time).toBe(f.advert.time.replay + f.advert.time.future)
    expect(f.totals.flow).toBe(['req', 'conv', 'group', 'anon'].reduce((n, c) => n + f.flow.classes[c].drops, 0))
    expect(f.totals.sweep).toBe(f.flow.sweep.drops)
    expect(f.totals.dead).toBe(f.flow.dead.drops)
    expect(f.totals.key).toBe(f.keys.reduce((n: number, k: { drops: number }) => n + k.drops, 0))
    expect(Object.keys(f.loop)).toEqual(['enabled', 'types'])
    expect(Object.keys(f.whitelist.limit)).toEqual(['per_day', 'hour', 'passed', 'over', 'checks', 'blocked'])
    expect(Object.keys(f.unscoped)).toEqual(['hops_max', 'drops'])
    expect(Object.keys(f.advert.time)).toEqual(['enabled', 'skew_mins', 'replay', 'future'])
    expect(Object.keys(f.path_first)).toEqual(['hops', 'later'])
    expect(Object.keys(f.keys[0])).toEqual(['prefix', 'secs', 'drops'])
    expect(Object.keys(f.flow)).toEqual(['enabled', 'direct', 'acl_mult', 'classes', 'direct_drops', 'evicted', 'table', 'sweep', 'dead'])
    expect(Object.keys(f.flow.sweep)).toEqual(['targets', 'mins', 'drops', 'tracked'])
    expect(Object.keys(f.flow.dead)).toEqual(['requests', 'mins', 'drops', 'revived', 'tracked', 'held'])
  })

  it('carries the made-up hops and airtime gate counters', () => {
    const f = MQTT_EXAMPLES.repeater.find(e => e.type === 'filter')!.payload as Record<string, any>
    expect(Object.keys(f.totals).slice(-2)).toEqual(['forged', 'air_gate'])
    expect(f.totals.forged).toBeTypeOf('number')
    expect(f.totals.air_gate).toBeTypeOf('number')
    expect(f.forged).toEqual({ listed: 52, run: 3 })
    expect(f.air_gate).toEqual({ enabled: true, limit: 10, over: 1 })
    const keys = Object.keys(f)
    expect(keys.slice(keys.indexOf('path_first'), keys.indexOf('keys') + 1)).toEqual(['path_first', 'forged', 'air_gate', 'keys'])
  })

  it('explains the two counters in every written language', () => {
    const copy = copyBlocks().get('mqttMessages') as Record<'en' | 'nl' | 'de', { notes: string[] }>
    for (const lang of ['en', 'nl', 'de'] as const) {
      const note = copy[lang].notes.find(n => n.includes('totals.forged'))
      expect(note, lang).toContain('air_gate.limit')
      expect(note, lang).toContain('null')
    }
  })

  it('has the frequency error in each packet message, and explains it in every written language', () => {
    for (const fw of ['repeater', 'roomServer', 'companion'] as const) {
      const packet = MQTT_EXAMPLES[fw].find(e => e.type === 'packets')!.payload as Record<string, unknown>
      expect(packet.freq_error, fw).toBe('-112')
      expect(Object.keys(packet).pop(), fw).toBe('freq_error')
    }
    const copy = copyBlocks().get('mqttMessages') as Record<'en' | 'nl' | 'de', { notes: string[] }>
    for (const lang of ['en', 'nl', 'de'] as const) {
      expect(copy[lang].notes.find(n => n.includes('freq_error')), lang).toContain('mqttN.freqerror')
    }
  })

  it('names the role in each status message', () => {
    const role = (fw: keyof typeof MQTT_EXAMPLES) => (MQTT_EXAMPLES[fw][0].payload as { role: string }).role
    expect([role('repeater'), role('roomServer'), role('companion')]).toEqual(['repeater', 'room_server', 'companion'])
  })

  it('switches firmware and says which topics it does not publish', () => {
    render(<MemoryRouter><MqttMessageExamples /></MemoryRouter>)
    expect(screen.getByTestId('mqtt-example-filter')).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/firmware/i), { target: { value: 'companion' } })
    expect(screen.queryByTestId('mqtt-example-filter')).toBeNull()
    expect(screen.getByText(/not published by this firmware: neighbors, filter, config/i)).toBeTruthy()
  })
})
