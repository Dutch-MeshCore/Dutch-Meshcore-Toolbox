// Stable and dev builds are both offered, and every version in a dropdown says which it is.
import { describe, it, expect, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, within, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DeviceList from '../components/flasher/DeviceList'
import FlashOptions from '../components/flasher/FlashOptions'
import type { DeviceFirmware, FlasherConfig, FlasherDevice } from '../types'
import { LangProvider } from '../hooks/useLang'
import { versionChannel, versionOptionLabel, versionsInChannel, type ChannelFilter } from '../utils/flasherUtils'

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

describe('versionsInChannel', () => {
  const versions = ['1.18.0.1', '1.18.0.1-dev', '1.17.1', 'custom']

  it('keeps every version for all, and only that channel otherwise', () => {
    expect(versionsInChannel(versions, 'all')).toEqual(versions)
    expect(versionsInChannel(versions, 'stable')).toEqual(['1.18.0.1', '1.17.1', 'custom'])
    expect(versionsInChannel(versions, 'dev')).toEqual(['1.18.0.1-dev', 'custom'])
  })
})

describe('DeviceList channel toggle', () => {
  const devices: FlasherDevice[] = [
    {
      maker: 'dutchmeshcore_repeater', class: 'community', name: 'Heltec V3', type: 'esp32',
      firmware: [{ role: 'repeater', version: {
        '1.17.1': { files: [file('a.bin')] },
        '1.18.0.1-dev': { files: [file('b.bin')] },
        '1.18.0.1': { files: [file('c.bin')] },
      } }],
    },
    {
      maker: 'official', class: 'community', name: 'RAK 4631', type: 'nrf52',
      firmware: [{ role: 'repeater', version: { 'v1.19.0': { files: [file('d.zip')] } } }],
    },
  ]
  const makers = { dutchmeshcore_repeater: { name: 'DMC Repeater' }, official: { name: 'Official' } }

  function renderList(channel: 'all' | 'stable' | 'dev', onChannelChange = vi.fn()) {
    render(
      <LangProvider>
        <DeviceList devices={devices} makerNames={makers} onSelect={vi.fn()} channel={channel} onChannelChange={onChannelChange} />
      </LangProvider>,
    )
    return onChannelChange
  }
  const options = (select: HTMLElement) => within(select).getAllByRole('option').map(o => o.textContent)

  it('shows every group and version for all', () => {
    renderList('all')
    expect(screen.getAllByRole('combobox')).toHaveLength(2)
    const toggle = screen.getByRole('group', { name: 'Release channel' })
    expect([...toggle.querySelectorAll('button')].map(b => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false'])
  })

  it('lists only dev builds, and hides a group without any', () => {
    renderList('dev')
    const selects = screen.getAllByRole('combobox')
    expect(selects).toHaveLength(1)
    expect(options(selects[0])).toEqual(['1.18.0.1-dev (dev)'])
    expect(screen.queryByText('Official')).toBeNull()
  })

  it('lists only stable releases', () => {
    renderList('stable')
    const [dmc, official] = screen.getAllByRole('combobox')
    expect(options(dmc)).toEqual(['1.18.0.1 (stable)', '1.17.1 (stable)'])
    expect(options(official)).toEqual(['v1.19.0 (stable)'])
  })

  it('reports a click on the toggle', () => {
    const onChange = renderList('all')
    fireEvent.click(screen.getByRole('button', { name: 'Dev only' }))
    expect(onChange).toHaveBeenCalledWith('dev')
  })
})

describe('FlashOptions channel', () => {
  const config = { role: { repeater: { icon: 'cell_tower', title: 'Repeater' } }, notice: {}, staticPath: '/firmware' } as unknown as FlasherConfig
  const device: FlasherDevice = { maker: 'dutchmeshcore_repeater', class: 'community', name: 'RAK 4631', type: 'nrf52', firmware: [] }
  const zip = (name: string) => ({ files: [{ type: 'nrf-dfu-zip' as const, name, title: 'x' }] })

  function renderOptions(firmware: DeviceFirmware, channel: 'all' | 'stable' | 'dev') {
    render(
      <MemoryRouter><LangProvider>
        <FlashOptions device={device} firmware={firmware} config={config} supported={true} onFlash={vi.fn()} onBack={vi.fn()} channel={channel} />
      </LangProvider></MemoryRouter>,
    )
    return within(screen.getByRole('combobox')).getAllByRole('option').map(o => o.textContent)
  }

  it('offers only the versions of the chosen channel', () => {
    const firmware: DeviceFirmware = { role: 'repeater', version: { 'v1.18.0.1-dev': zip('a.zip'), 'v1.18.0.1': zip('b.zip') } }
    expect(renderOptions(firmware, 'dev')).toEqual(['v1.18.0.1-dev (dev)'])
  })

  it('offers every version when the firmware has none in that channel', () => {
    const firmware: DeviceFirmware = { role: 'repeater', version: { 'v1.18.0': zip('a.zip'), 'v1.17.1': zip('b.zip') } }
    expect(renderOptions(firmware, 'dev')).toEqual(['v1.18.0 (stable)', 'v1.17.1 (stable)'])
  })
})

describe('DeviceList keeps open groups across a channel switch', () => {
  const devices: FlasherDevice[] = [{
    maker: 'dutchmeshcore_repeater', class: 'community', name: 'Heltec V3', type: 'esp32',
    firmware: [{ role: 'repeater', version: {
      '1.18.0.1-dev': { files: [file('b.bin')] },
      '1.18.0.1': { files: [file('c.bin')] },
    } }],
  }]

  function Harness() {
    const [channel, setChannel] = useState<ChannelFilter>('all')
    return <DeviceList devices={devices} makerNames={{ dutchmeshcore_repeater: { name: 'DMC Repeater' } }} onSelect={vi.fn()} channel={channel} onChannelChange={setChannel} />
  }

  it('leaves an expanded group expanded', () => {
    render(<LangProvider><Harness /></LangProvider>)
    const header = () => screen.getByText('DMC Repeater').closest('button') as HTMLButtonElement
    fireEvent.click(header())
    expect(header()).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Dev only' }))
    expect(header()).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Heltec V3')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'All' }))
    expect(header()).toHaveAttribute('aria-expanded', 'true')
  })
})
