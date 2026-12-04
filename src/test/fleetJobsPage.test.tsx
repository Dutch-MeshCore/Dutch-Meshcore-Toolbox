import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import FleetJobsPage from '../pages/FleetJobsPage'

const SEED = '0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20'

function renderPage() {
  return render(
    <LangProvider>
      <MemoryRouter initialEntries={['/fleet-jobs']}><FleetJobsPage /></MemoryRouter>
    </LangProvider>,
  )
}

beforeEach(() => localStorage.clear())

describe('FleetJobsPage', () => {
  it('signs the same job as dmc_fleet.py and numbers the next one', () => {
    renderPage()
    fireEvent.change(screen.getByLabelText(/or paste the key/i), { target: { value: SEED } })
    fireEvent.click(screen.getByRole('button', { name: /^use$/i }))
    expect(screen.getByTestId('fleet-key').textContent).toContain('ebVWLo/mVPlAeLES6KmLp5AfhTrmlb7X4OORC60ElmQ')
    expect((screen.getByLabelText(/job number/i) as HTMLInputElement).value).toBe('1')

    fireEvent.change(screen.getByLabelText(/^fleet channel/i), { target: { value: '#my-fleet' } })
    fireEvent.change(screen.getByLabelText(/commands/i), { target: { value: 'get flood.max' } })
    fireEvent.change(screen.getByLabelText(/expires after/i), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: /sign job/i }))
    // Vector from tools/dmc_fleet.py (counter 1, target *, no ack, no expiry).
    expect(screen.getByTestId('fleet-blob').textContent).toBe(
      '010079b5562e010000000000000000000000012a67657420666c6f6f642e6d6178c6e766ec5396bb0d8c7c6558b6333f603d6375a6efada612d157b62a23b5c553a9bdb0c626ee8d6fa30a7bdd5b8e8a653f8f17e7b0c5ebbf2befcc27d1dca00e')
    expect(localStorage.getItem('dmc-fleet-counter-79b5562e')).toBe('1')
  })

  it('explains why a job cannot be signed', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: /sign job/i }))
    expect(screen.getByRole('alert').textContent).toMatch(/make or load a key first/i)
  })

  it('checks an ack', () => {
    renderPage()
    fireEvent.change(screen.getByLabelText(/or paste the key/i), { target: { value: SEED } })
    fireEvent.click(screen.getByRole('button', { name: /^use$/i }))
    fireEvent.change(screen.getByLabelText(/node public key/i), {
      target: { value: '0bbc346a57667c380120bd9c7fd7e51d2c5fdfea37cd2f5bf405b2c6bf6f2d78' },
    })
    fireEvent.change(screen.getByLabelText(/ack line/i), { target: { value: 'Node A: #7 ok 0bbc34 1be7205b OK - flood.max 48' } })
    fireEvent.click(screen.getByRole('button', { name: /^check$/i }))
    expect(screen.getByTestId('fleet-ack-result').textContent).toBe('Valid: #7 ok OK - flood.max 48')
  })
})
