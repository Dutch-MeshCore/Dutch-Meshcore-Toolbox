import { useState } from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import MqttSettingsForm from '../components/config/MqttSettingsForm'
import {
  MQTT_PRESETS, buildMqttCommands, cloneMqttSettings, defaultMqttSettings, type MqttSettings,
} from '../lib/config/mqttCommands'

function Harness({ start, seen }: { start: MqttSettings; seen: (s: MqttSettings) => void }) {
  const [v, setV] = useState(start)
  return <MqttSettingsForm value={v} onChange={n => { setV(n); seen(n) }} onSendCommand={async () => ''} />
}

// What a connected node reported: the DMC defaults, plus a preset this toolbox does not know
// (a newer firmware, say) and another firmware preset with its credential.
function nodeSettings(): MqttSettings {
  const s = defaultMqttSettings()
  s.slots[0].preset = 'dutchmeshcore-1'
  s.slots[1].preset = 'dutchmeshcore-2'
  s.slots[2].preset = 'meshcore-analyzer-eu'
  s.slots[3].preset = 'someone-elses-broker'
  s.slots[4].preset = MQTT_PRESETS[0]
  s.slots[4].token = 'kept-token'
  return s
}

function setup() {
  const start = nodeSettings()
  let last = cloneMqttSettings(start)
  render(<Harness start={start} seen={s => { last = s }} />)
  fireEvent.click(screen.getByRole('button', { name: /Broker slots/ }))
  const selects = () => screen.getAllByRole('combobox').filter(el => el.closest('.mqtt-slot')) as HTMLSelectElement[]
  return { start, selects, last: () => last }
}

describe('USB Setup MQTT slots with a preset of another broker', () => {
  it('shows the preset the node has, as it is', () => {
    const { selects } = setup()
    expect(selects().map(s => s.value)).toEqual([
      'dutchmeshcore-1', 'dutchmeshcore-2', 'meshcore-analyzer-eu', 'someone-elses-broker', MQTT_PRESETS[0], 'none',
    ])
  })

  it('offers none, custom and the firmware presets in the picker', () => {
    const { selects } = setup()
    const options = [...selects()[5].options].map(o => o.value)
    expect(options).toEqual(['none', 'custom', ...MQTT_PRESETS])
  })

  it('does not overwrite or clear those slots when another slot changes', () => {
    const { start, selects, last } = setup()
    fireEvent.change(selects()[5], { target: { value: 'custom' } })
    const { cmds } = buildMqttCommands(last(), start)
    expect(cmds).toEqual(['set mqtt6.preset custom'])
    expect(last().slots[3].preset).toBe('someone-elses-broker')
    expect(last().slots[4]).toMatchObject({ preset: MQTT_PRESETS[0], token: 'kept-token' })
  })

  it('changes such a slot only when the user picks another preset for it', () => {
    const { start, selects, last } = setup()
    fireEvent.change(selects()[3], { target: { value: 'none' } })
    expect(buildMqttCommands(last(), start).cmds).toEqual(['set mqtt4.preset none'])
  })
})
