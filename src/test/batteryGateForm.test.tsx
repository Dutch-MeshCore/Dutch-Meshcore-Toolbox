import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import BatteryGateForm from '../components/config/BatteryGateForm'
import { defaultBatteryGateSettings } from '../lib/config/batteryGateCommands'

describe('BatteryGateForm', () => {
  it('toggles the gate and edits the thresholds', () => {
    const onChange = vi.fn()
    render(<BatteryGateForm value={defaultBatteryGateSettings()} onChange={onChange} onSendCommand={async () => ''} />)
    fireEvent.click(screen.getByLabelText(/enable battery gate/i))
    expect(onChange.mock.calls[onChange.mock.calls.length - 1][0].enabled).toBe(true)
    fireEvent.change(screen.getByLabelText(/resume/i), { target: { value: '3800' } })
    expect(onChange.mock.calls[onChange.mock.calls.length - 1][0].resumeMv).toBe(3800)
  })

  it('explains an invalid pair', () => {
    render(
      <BatteryGateForm
        value={{ enabled: true, cutMv: 3600, resumeMv: 3500 }}
        onChange={() => {}}
        onSendCommand={async () => ''}
      />,
    )
    expect(screen.getByRole('alert').textContent).toMatch(/higher than cut-off/i)
  })

  it('shows the parsed live status', async () => {
    const send = vi.fn(async () => '> on, suspended, 3311 mV, cut 3400/resume 3600 mV, for 1260s, suspended 2x, held 412')
    render(<BatteryGateForm value={defaultBatteryGateSettings()} onChange={() => {}} onSendCommand={send} />)
    fireEvent.click(screen.getByRole('button', { name: /read live status/i }))
    const status = await screen.findByTestId('batgate-status')
    expect(send).toHaveBeenCalledWith('get bat.gate.status')
    expect(status.textContent).toBe('suspended, 3311 mV, for 21m 0s, suspended 2x, 412 packets held back')
  })

  it('shows a board without a battery reading', async () => {
    const send = async () => '> off, no battery reading, cut 3400/resume 3600 mV'
    render(<BatteryGateForm value={defaultBatteryGateSettings()} onChange={() => {}} onSendCommand={send} />)
    fireEvent.click(screen.getByRole('button', { name: /read live status/i }))
    expect((await screen.findByTestId('batgate-status')).textContent).toBe('off, no battery reading')
  })
})
