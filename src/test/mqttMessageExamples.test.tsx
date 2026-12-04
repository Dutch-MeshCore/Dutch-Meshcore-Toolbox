import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MqttMessageExamples from '../components/mqtt/MqttMessageExamples'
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
