import { describe, expect, it } from 'vitest'
import { afToDutyCycle, dutyCycleCommand, dutyCycleToAf, matchPreset, nameMaxBytes, OWNER_INFO_MAX_BYTES, parseRadioPresets } from '../utils/configUtils'
import { isDcGateImplemented } from '../lib/config/regionCommands'
import { assembleMqttSettings, buildMqttCommands, cloneMqttSettings, defaultMqttSettings, MQTT_PRESETS, PRESET_CREDENTIALS } from '../lib/config/mqttCommands'
import { parseFilterChannels } from '../lib/config/filterCommands'
import { NL_RADIO } from '../data/radio'

// Shape of https://api.meshcore.nz/api/v1/config, read 2026-12-01.
const entry = (title: string, frequency: string, sf: string, bw: string, cr: string) =>
  ({ title, description: 'x', frequency, spreading_factor: sf, bandwidth: bw, coding_rate: cr })
const API = {
  config: {
    suggested_radio_settings: {
      entries: [
        entry('Australia', '915.800', '10', '250', '5'),
        entry('EU/UK (Narrow)', '869.618', '8', '62.5', '8'),
        entry('Hungary', '869.618', '7', '62.5', '5'),
        entry('Netherlands', '869.618', '7', '62.5', '5'),
        entry('Netherlands (Limburg)', '869.618', '8', '62.5', '8'),
        { title: 'Broken' },
      ],
    },
  },
}

describe('radio presets', () => {
  const presets = parseRadioPresets(API)
  const nl = {
    freq: NL_RADIO.frequencyMHz.value, bw: NL_RADIO.bandwidthKHz.value,
    sf: String(NL_RADIO.spreadingFactor.value), cr: String(NL_RADIO.codingRate.value),
  }

  it('reads the list the MeshCore API serves, with numbers', () => {
    expect(presets.map(p => p.title)).toContain('EU/UK (Narrow)')
    expect(presets.find(p => p.title === 'Netherlands')).toEqual({
      title: 'Netherlands', frequency: 869.618, spreading_factor: 7, bandwidth: 62.5, coding_rate: 5,
    })
    expect(presets.some(p => p.title === 'Broken')).toBe(false)
  })

  it('gives no presets for an unexpected answer', () => {
    for (const bad of [null, [], {}, { config: {} }, 'x']) expect(parseRadioPresets(bad)).toEqual([])
  })

  it('names the Dutch settings Netherlands, not another country with the same values', () => {
    expect(matchPreset(presets, nl).title).toBe('Netherlands')
  })

  it('does not call unknown settings by the first preset in the list', () => {
    expect(matchPreset(presets, { freq: '868.000', bw: '125', sf: '9', cr: '6' }).title).toBe('Custom')
  })
})

describe('limits', () => {
  it('matches the advert name limits in the firmware docs', () => {
    expect(nameMaxBytes(0, 0)).toBe(31)
    expect(nameMaxBytes(52.1, 5.3)).toBe(23)
  })
})

describe('replies of v1.18.0.1 firmware', () => {
  it('knows the auto state of neighbour publishing', () => {
    for (const [reply, on] of [['> auto (active)', true], ['> auto (inactive)', false], ['> on', true], ['> off', false]] as const) {
      const s = assembleMqttSettings({ 'mqtt.neighbors': reply })
      expect(s.neighborsSupported, reply).toBe(true)
      expect(s.neighbors, reply).toBe(on)
      expect(buildMqttCommands({ ...s, origin: 'x' }, s).cmds.some(c => c.startsWith('set mqtt.neighbors'))).toBe(false)
    }
    expect(assembleMqttSettings({ 'mqtt.neighbors': '> Unknown command' }).neighborsSupported).toBe(false)
  })

  it('reads blocked channels with either hash suffix', () => {
    expect(parseFilterChannels('> Public (11), #test (5c)')).toEqual(['Public', '#test'])
    expect(parseFilterChannels('> Public (11 hash), #test (5c hash)')).toEqual(['Public', '#test'])
  })
})

describe('duty cycle', () => {
  it('survives the trip through the airtime factor for every whole percentage', () => {
    for (let dc = 1; dc <= 100; dc++) expect(afToDutyCycle(dutyCycleToAf(dc)), String(dc)).toBe(dc)
  })

  it('uses set dutycycle, which takes 1-100, where the firmware has it (v1.15)', () => {
    expect(dutyCycleCommand([1, 18, 0], dutyCycleToAf(1))).toBe('set dutycycle 1')
    expect(dutyCycleCommand([1, 15, 0], 9)).toBe('set dutycycle 10')
    expect(dutyCycleCommand([1, 14, 1], 9)).toBe('set af 9')
  })
})

describe('what firmware v1.18.0.1 accepts', () => {
  it('keeps the owner info limit of the firmware buffer', () => {
    expect(OWNER_INFO_MAX_BYTES).toBe(119)
  })

  it('shows region gating only where the firmware really gates', () => {
    expect(isDcGateImplemented('> off', '> duty 3%, gate level 0/2')).toBe(true)
    // A room server stores dc.gate and answers the status request with the plain setting.
    expect(isDcGateImplemented('> off', '> off')).toBe(false)
    expect(isDcGateImplemented('> on', '> on')).toBe(false)
    expect(isDcGateImplemented('??: dc.gate', '??: dc.gate.status')).toBe(false)
  })

  it('can set the credentials a preset cannot work without', () => {
    for (const id of Object.keys(PRESET_CREDENTIALS)) expect(MQTT_PRESETS).toContain(id)
    const base = defaultMqttSettings()
    const next = cloneMqttSettings(base)
    Object.assign(next.slots[0], { preset: 'meshrank', token: 'abc', username: 'no', server: 'no' })
    Object.assign(next.slots[1], { preset: 'inwmesh', username: 'u', password: 'p' })
    Object.assign(next.slots[2], { preset: 'analyzer-eu', token: 'no', password: 'no' })
    expect(buildMqttCommands(next, base).cmds).toEqual([
      'set mqtt1.preset meshrank', 'set mqtt1.token abc',
      'set mqtt2.preset inwmesh', 'set mqtt2.username u', 'set mqtt2.password p',
      'set mqtt3.preset analyzer-eu',
    ])
  })
})

// The forms are markup around these limits, so read them from the source.
describe('USB Setup form limits', () => {
  const src = import.meta.glob('../components/config/{ConfigForm,MqttSettingsForm,HardwareSettingsForm,FilterSettingsForm}.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
  const form = (n: string) => src[`../components/config/${n}.tsx`].replace(/\r\n/g, '\n')

  it('offers the loop detection modes the firmware accepts', () => {
    const block = form('ConfigForm').match(/value=\{vars\['loop\.detect'\]\}[\s\S]*?<\/select>/)![0]
    expect([...block.matchAll(/<option value="(\w+)"/g)].map(m => m[1])).toEqual(['off', 'minimal', 'moderate', 'strict'])
  })

  // char password[16] and guest_password[16] in CommonCLI.h: the rest is cut without an error,
  // and the password that was typed then does not log in.
  it('does not accept a longer password than the firmware stores', () => {
    for (const value of ["vars['guest.password']", 'device.password']) {
      expect(form('ConfigForm'), value).toContain(`value={${value}}\n          maxLength={15}`)
    }
  })

  it('does not accept longer MQTT values than the firmware stores', () => {
    const max = (expr: string) => Number(form('MqttSettingsForm').match(new RegExp(`value=\\{${expr}\\} maxLength=\\{(\\d+)\\}`))?.[1])
    const want: Record<string, number> = {
      'value.origin': 31, 'value.iata': 3, 'value.ntp': 63, 'value.email': 63, 'value.owner': 64, 'value.wifiSsid': 31,
      'value.wifiPassword': 63, 'value.timezone': 31, 'sl.server': 63, 'sl.username': 31, 'sl.password': 63, 'sl.topic': 95,
      'sl.token': 47, 'sl.audience': 63, 'value.alertPsk': 32, 'value.alertHashtag': 23, 'value.alertRegion': 30, 'value.snmpCommunity': 23,
    }
    for (const [k, v] of Object.entries(want)) expect(max(k.replace('.', '\\.')), k).toBe(v)
    expect(form('HardwareSettingsForm')).toContain('value={value.bridgeSecret} maxLength={15}')
  })

  it('makes no claim the firmware contradicts', () => {
    expect(form('MqttSettingsForm')).not.toMatch(/write-only|PSRAM boards only/)
    expect(form('ConfigForm')).not.toMatch(/delay \(s\)|\/64 bytes/)
    expect(form('FilterSettingsForm')).not.toMatch(/public-channel text|publieke kanalen|öffentlicher Kanäle/)
  })
})
