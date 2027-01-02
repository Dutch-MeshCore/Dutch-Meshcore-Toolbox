import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import { MQTT_PRESETS } from '../lib/config/mqttCommands'
import { MQTT_EXAMPLES } from '../data/mqttMessages'
import { firmwareLabel } from '../lib/config/filterTemplates'
import { defaultFilterSettings, type FilterSettings } from '../lib/config/filterCommands'
import { FIRMWARE_HELP } from '../components/flasher/firmwareHelpContent'
import GettingStartedPage from '../pages/GettingStartedPage'
import keygenSource from '../pages/KeygenPage.tsx?raw'
import i18nSource from '../i18n.ts?raw'
import geofenceSource from '../pages/GeofencePage.tsx?raw'

const show = (page: React.ReactNode) =>
  render(<LangProvider><MemoryRouter>{page}</MemoryRouter></LangProvider>)

describe('facts that had gone out of date', () => {
  // MQTTPresets.h at dmc-repeater-mqtt-v1.19.0.1 declares 44, these two last.
  it('has every broker preset of the stable MQTT build, in firmware order', () => {
    expect(MQTT_PRESETS).toHaveLength(44)
    expect(MQTT_PRESETS.slice(-3)).toEqual(['virginiamesh', 'nodakmesh', 'westmichmesh'])
  })

  // MQTTMessageBuilder.cpp publishes the stored intervals, and those are milliseconds.
  it('shows the MQTT intervals of the config message in milliseconds', () => {
    const config = MQTT_EXAMPLES.repeater.find(e => e.type === 'config')!.payload as Record<string, any>
    expect(config.mqtt).toMatchObject({ status_interval: 300000, filter_interval: 60000, neighbors_interval: 86400000 })
  })

  // "v1.19.0.1-dev" reads like the stable v1.19.0.1, which has none of these rules.
  it('says which dev build a filter template needs', () => {
    const label = (minFirmware: string, settings: Partial<FilterSettings>, lang: string) =>
      firmwareLabel({ minFirmware, settings: { ...defaultFilterSettings(), ...settings } }, lang)
    expect(label('v1.19.0.1', { loopCheck: true }, 'en')).toBe('v1.19.0.1')
    expect(label('v1.19.0.1-dev', { loopCheck: true }, 'en')).toBe('dev build of 18 December 2026')
    expect(label('v1.19.0.1-dev', { loopCheck: true, forgedHops: ['011E'] }, 'nl')).toBe('dev-build van 26 december 2026')
    expect(label('v1.19.0.1-dev', {}, 'de')).toBe('v1.19.0.1-dev')
  })

  // A full repeater ID in `filter path` matches from v1.19.0.1.
  it('asks v1.19.0.1 for a geofence template', () => {
    expect(geofenceSource).toContain("minFirmware: 'v1.19.0.1'")
  })

  it('names the DMC companion builds on the first page, not only Meshcomod', () => {
    show(<GettingStartedPage />)
    const text = document.body.textContent ?? ''
    expect(text).toContain('DMC Companion Filter')
    expect(text).toContain('DMC Companion Observer')
    expect(text).not.toContain('v1.18.0.1-dev')
    expect(text).toContain('SF7')
  })

  it('does not call released functions dev-only in the flasher help', () => {
    for (const lang of ['nl', 'en', 'de'] as const) {
      for (const id of ['dutchmeshcore_repeater', 'dutchmeshcore'] as const) {
        expect(JSON.stringify(FIRMWARE_HELP[id][lang])).not.toMatch(/dev.?build/i)
      }
      expect(JSON.stringify(FIRMWARE_HELP.meshcomod[lang])).not.toContain('v1.18')
    }
  })

  it('shows no HTML tags in the import steps of the key generator', () => {
    const withTags = [...new Set([...i18nSource.matchAll(/^ +(modal_\w+): '.*<(?:strong|code|a)\b/gm)].map(m => m[1]))]
    expect(withTags.length).toBeGreaterThan(5)
    for (const key of withTags) expect(keygenSource, key).not.toContain(`<li>{t('${key}')}</li>`)
  })
})
