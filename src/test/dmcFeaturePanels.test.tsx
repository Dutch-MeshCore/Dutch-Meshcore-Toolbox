import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MeshClockForm from '../components/config/MeshClockForm'
import PowerForm from '../components/config/PowerForm'
import Radio2Form from '../components/config/Radio2Form'
import FleetForm from '../components/config/FleetForm'
import FilterSettingsForm from '../components/config/FilterSettingsForm'
import { defaultMeshClockSettings } from '../lib/config/meshClockCommands'
import { defaultRadio2Settings, parseRadio2 } from '../lib/config/radio2Commands'
import { defaultFilterSettings } from '../lib/config/filterCommands'

const last = <T,>(fn: ReturnType<typeof vi.fn>) => fn.mock.calls[fn.mock.calls.length - 1][0] as T

describe('MeshClockForm', () => {
  it('edits the settings and says when the node did not report them', () => {
    const onChange = vi.fn()
    render(<MeshClockForm value={defaultMeshClockSettings()} onChange={onChange} onSendCommand={async () => ''} />)
    expect(screen.getByText(/only reports these values while sync is running/i)).toBeTruthy()
    fireEvent.click(screen.getByLabelText(/signed adverts/i))
    expect(last<{ enabled: boolean }>(onChange).enabled).toBe(true)
    fireEvent.change(screen.getByLabelText(/quorum/i), { target: { value: '7' } })
    expect(last<{ quorum: number }>(onChange).quorum).toBe(7)
  })

  it('flags an out-of-range quorum', () => {
    render(<MeshClockForm value={{ ...defaultMeshClockSettings(), quorum: 20, paramsKnown: true }} onChange={() => {}} onSendCommand={async () => ''} />)
    expect(screen.getByRole('alert').textContent).toMatch(/3 to 16/)
  })

  it('reads the live status', async () => {
    const send = vi.fn(async () => '> on, synced, src 0/5 w300s t360m, last 14:00 4/12/2026 +2y202d, now 14:02 4/12/2026 UTC')
    render(<MeshClockForm value={defaultMeshClockSettings()} onChange={() => {}} onSendCommand={send} />)
    fireEvent.click(screen.getByRole('button', { name: /read live status/i }))
    const s = await screen.findByTestId('meshclock-status')
    expect(send).toHaveBeenCalledWith('clock mesh')
    expect(s.textContent).toBe('synced, sources 0/5, last sync 14:00 4/12/2026 (+2y202d), node clock 14:02 4/12/2026 UTC')
  })

  it('names the standby reason', async () => {
    const send = async () => '> on, standby (set by admin), now 14:02 4/12/2026 UTC'
    render(<MeshClockForm value={defaultMeshClockSettings()} onChange={() => {}} onSendCommand={send} />)
    fireEvent.click(screen.getByRole('button', { name: /read live status/i }))
    expect((await screen.findByTestId('meshclock-status')).textContent).toBe('standby (set by an admin), node clock 14:02 4/12/2026 UTC')
  })
})

describe('PowerForm', () => {
  it('shows only the supported settings', () => {
    render(<PowerForm value={{ rxps: 'off', cpuFreq: null }} onChange={() => {}} onSendCommand={async () => ''} />)
    expect(screen.getByLabelText(/receive power save/i)).toBeTruthy()
    expect(screen.queryByLabelText(/cpu clock/i)).toBeNull()
  })

  it('picks a level and a clock', () => {
    const onChange = vi.fn()
    render(<PowerForm value={{ rxps: 'off', cpuFreq: 'default' }} onChange={onChange} onSendCommand={async () => ''} />)
    fireEvent.change(screen.getByLabelText(/receive power save/i), { target: { value: '2' } })
    expect(last<{ rxps: unknown }>(onChange).rxps).toBe(2)
    fireEvent.change(screen.getByLabelText(/cpu clock/i), { target: { value: '80' } })
    expect(last<{ cpuFreq: unknown }>(onChange).cpuFreq).toBe(80)
  })

  it('reads the duty cycle', async () => {
    const send = vi.fn(async () => '> 2, listen 12.5% (rx 4 ms, sleep 28 ms)')
    render(<PowerForm value={{ rxps: 2, cpuFreq: null }} onChange={() => {}} onSendCommand={send} />)
    fireEvent.click(screen.getByRole('button', { name: /receive duty cycle/i }))
    expect((await screen.findByTestId('power-rxps-status')).textContent).toBe('Level 2, listening 12.5% (rx 4 ms, sleep 28 ms)')
  })
})

describe('Radio2Form', () => {
  it('refuses to switch on without a preset', () => {
    render(<Radio2Form value={{ ...defaultRadio2Settings(), enabled: true }} onChange={() => {}} onSendCommand={async () => ''} />)
    expect(screen.getByRole('alert').textContent).toMatch(/second preset before switching/i)
  })

  it('edits the preset and the policy', () => {
    const onChange = vi.fn()
    const value = parseRadio2('> off, params 869.618,62.5,8,8, period 60s, window 3000ms, wait 2000ms, ttl 120s, tx on, cross all, dir both')
    render(<Radio2Form value={value} onChange={onChange} onSendCommand={async () => ''} />)
    fireEvent.change(screen.getByLabelText(/frequency/i), { target: { value: '869.525' } })
    expect(last<{ freq: number }>(onChange).freq).toBe(869.525)
    fireEvent.change(screen.getByLabelText(/what may cross/i), { target: { value: 'adverts' } })
    expect(last<{ cross: string }>(onChange).cross).toBe('adverts')
  })

  it('reads status and statistics', async () => {
    const send = vi.fn(async (cmd: string) => (cmd === 'radio2 status'
      ? '> home, next 41s, q 0/16, win 12/3/0 run/skip/cut, drop 0/0/0/0 full/exp/listen/pool'
      : '> rx 10/2, tx 5/1, air 30/2s home/alt, cross in 3 out 4'))
    render(<Radio2Form value={defaultRadio2Settings()} onChange={() => {}} onSendCommand={send} />)
    fireEvent.click(screen.getByRole('button', { name: /read status/i }))
    expect((await screen.findByTestId('radio2-status')).textContent).toBe(
      'on the home preset, next window in 41 s, queue 0/16, windows 12 run, 3 skipped, 0 cut, dropped 0 full, 0 expired, 0 listen-only, 0 no buffer')
    fireEvent.click(screen.getByRole('button', { name: /read statistics/i }))
    expect((await screen.findByTestId('radio2-stats')).textContent).toBe(
      'home rx 10 tx 5 (30 s air), second rx 2 tx 1 (2 s air), crossed in 3 out 4')
  })
})

describe('FleetForm', () => {
  const initial = { enabled: false, channelSet: false, keys: 0, tags: [], maxLevel: 'config', last: null }

  it('sends enrolment commands right away and refreshes the status', async () => {
    const sent: string[] = []
    const send = vi.fn(async (cmd: string) => {
      sent.push(cmd)
      if (cmd === 'fleet status') return 'fleet off ch:set keys:0 tags:- max:config'
      if (cmd === 'fleet key') return '0:- 1:-'
      return 'OK - fleet channel hash 5c'
    })
    render(<MemoryRouter><FleetForm initial={initial} onSendCommand={send} /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText(/fleet channel/i), { target: { value: '#my-fleet' } })
    fireEvent.click(screen.getByRole('button', { name: /set channel/i }))
    expect(await screen.findByTestId('fleet-message')).toBeTruthy()
    expect(sent[0]).toBe('fleet channel #my-fleet')
    expect(sent).toContain('fleet status')
    expect((await screen.findByTestId('fleet-status')).textContent).toMatch(/channel set/)
  })

  it('does not send an invalid key or tags', async () => {
    const send = vi.fn(async () => '')
    render(<MemoryRouter><FleetForm initial={initial} onSendCommand={send} /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText(/key slot 0: admin public key/i), { target: { value: 'nope' } })
    fireEvent.click(screen.getAllByRole('button', { name: /set key/i })[0])
    expect((await screen.findByTestId('fleet-message')).textContent).toMatch(/not valid/i)
    expect(send).not.toHaveBeenCalled()
  })
})

describe('FilterSettingsForm additions', () => {
  it('adds a private watch channel, an allow exception and a min SNR', () => {
    const onChange = vi.fn()
    const { rerender } = render(<FilterSettingsForm value={defaultFilterSettings()} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText(/min snr/i), { target: { value: '-7.3' } })
    expect(last<{ snrMin: number }>(onChange).snrMin).toBe(-7.25)

    fireEvent.click(screen.getByRole('button', { name: /paths, senders/i }))
    fireEvent.change(screen.getByLabelText(/^name$/i), { target: { value: 'ops' } })
    fireEvent.change(screen.getByLabelText(/key \(32 or 64 hex\)/i), { target: { value: '8B3387E9C5CDEA6AC9E5EDBAA115CD72' } })
    fireEvent.click(screen.getByRole('button', { name: /add private channel/i }))
    const withKey = last<ReturnType<typeof defaultFilterSettings>>(onChange)
    expect(withKey.watch).toEqual(['ops'])
    expect(withKey.watchKeys).toEqual({ ops: '8b3387e9c5cdea6ac9e5edbaa115cd72' })

    rerender(<FilterSettingsForm value={withKey} onChange={onChange} />)
    expect(screen.getByText('ops (key)')).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/sender pattern/i), { target: { value: 'PA1XYZ' } })
    fireEvent.change(screen.getByLabelText(/channel \(empty = any\)/i), { target: { value: 'Public' } })
    { const adds = screen.getAllByRole('button', { name: /^add$/i }); fireEvent.click(adds[adds.length - 1]) }
    expect(last<{ allows: unknown }>(onChange).allows).toEqual([{ sender: 'PA1XYZ', channel: 'Public' }])
  })

  it('shows the advert cache fill and hides the additions on older firmware', () => {
    const old = { soft: true, channelHash: true, dryrun: true, advert: true, age: true, path: true, rules: true, allow: false, snr: false, loop: false, whitelist: false, unscoped: false, flow: false, watch: true, whitelistLimit: false, pathFirst: false, longPathList: false, key: false, guard: false, air: false, forged: false, lite: false, companion: false, echo: false }
    render(<FilterSettingsForm value={defaultFilterSettings()} onChange={() => {}} features={old} advertCache={{ used: 87, capacity: 2048 }} />)
    expect(screen.getByText('Cache: 87 of 2048 origins this window')).toBeTruthy()
    expect(screen.queryByLabelText(/min snr/i)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /paths, senders/i }))
    expect(screen.queryByRole('button', { name: /add private channel/i })).toBeNull()
    expect(screen.queryByText(/allow exceptions/i)).toBeNull()
  })
})
