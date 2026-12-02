// Stable and dev builds are both offered, and every version in a dropdown says which it is.
import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DeviceList from '../components/flasher/DeviceList'
import FlashOptions from '../components/flasher/FlashOptions'
import type { DeviceFirmware, FlasherConfig, FlasherDevice } from '../types'
import { LangProvider } from '../hooks/useLang'
import { versionChannel, versionOptionLabel } from '../utils/flasherUtils'

const NAMES = { stable: 'stable', dev: 'dev' }

describe('versionChannel', () => {
  it.each([
    ['1.18.0.1', 'stable'],
    ['v1.18.0', 'stable'],
    ['v1.18.0 – Full flash', 'stable'],
    ['1.18.0.1-dev', 'dev'],
    ['v1.18.0.1-dev – App update', 'dev'],
    ['v1.18.0.1-pre8', 'dev'],
    ['1.16.0-dev', 'dev'],
  ])('%s is %s', (label, channel) => {
    expect(versionChannel(label)).toBe(channel)
  })

  it('has no channel for a label that is not a version', () => {
    expect(versionChannel('custom')).toBeNull()
    expect(versionChannel('')).toBeNull()
  })
})

describe('versionOptionLabel', () => {
  it('names the channel after the version', () => {
    expect(versionOptionLabel('1.18.0.1', NAMES)).toBe('1.18.0.1 (stable)')
    expect(versionOptionLabel('1.18.0.1-dev', NAMES)).toBe('1.18.0.1-dev (dev)')
    expect(versionOptionLabel('v1.18.0 – Full flash', NAMES)).toBe('v1.18.0 – Full flash (stable)')
  })

  it('leaves a label that is not a version alone', () => {
    expect(versionOptionLabel('custom', NAMES)).toBe('custom')
  })
})

const file = (name: string) => ({ type: 'flash-update' as const, name, title: 'App bin' })

describe('DeviceList version dropdown', () => {
  const devices: FlasherDevice[] = [{
    maker: 'dutchmeshcore_repeater', class: 'community', name: 'Heltec V3', type: 'esp32',
    firmware: [{ role: 'repeater', version: {
      '1.17.1': { files: [file('a.bin')] },
      '1.18.0.1-dev': { files: [file('b.bin')] },
      '1.18.0.1': { files: [file('c.bin')] },
    } }],
  }]

  function renderList() {
    render(
      <LangProvider>
        <DeviceList devices={devices} makerNames={{ dutchmeshcore_repeater: { name: 'DMC Repeater' } }} onSelect={vi.fn()} />
      </LangProvider>,
    )
    return screen.getByRole('combobox') as HTMLSelectElement
  }

  it('offers the dev build next to the stable ones, each named', () => {
    const select = renderList()
    expect(within(select).getAllByRole('option').map(o => o.textContent)).toEqual([
      '1.18.0.1 (stable)',
      '1.18.0.1-dev (dev)',
      '1.17.1 (stable)',
    ])
  })

  it('opens on the stable build, not on the dev build of the same version', () => {
    expect(renderList()).toHaveValue('1.18.0.1')
  })
})

describe('FlashOptions version dropdown', () => {
  const config = { role: { repeater: { icon: 'cell_tower', title: 'Repeater' } }, notice: {}, staticPath: '/firmware' } as unknown as FlasherConfig
  const device: FlasherDevice = { maker: 'dutchmeshcore_repeater', class: 'community', name: 'RAK 4631', type: 'nrf52', firmware: [] }
  const firmware: DeviceFirmware = { role: 'repeater', version: {
    'v1.18.0.1-dev': { files: [{ type: 'nrf-dfu-zip', name: 'a.zip', title: 'x' }] },
    'v1.18.0.1': { files: [{ type: 'nrf-dfu-zip', name: 'b.zip', title: 'x' }] },
  } }

  it('names every version stable or dev', () => {
    render(
      <MemoryRouter><LangProvider>
        <FlashOptions device={device} firmware={firmware} config={config} supported={true} onFlash={vi.fn()} onBack={vi.fn()} />
      </LangProvider></MemoryRouter>,
    )
    const select = screen.getByRole('combobox')
    expect(within(select).getAllByRole('option').map(o => o.textContent)).toEqual([
      'v1.18.0.1 (stable)',
      'v1.18.0.1-dev (dev)',
    ])
    expect(select).toHaveValue('v1.18.0.1')
  })
})
