import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act, render, screen } from '@testing-library/react'
import { roPasswordSetCommand, setReplyError, RO_PASSWORD_MAX_LENGTH } from '../lib/config/roPassword'
import { varSupported } from '../utils/configUtils'
import { DEFAULT_DEVICE_VARS, type SerialDeviceInfo } from '../types'

// The read-only login password (`ro.password`, NodePrefs::ro_password[16]) came with
// v1.19. CommonCLI.cpp: `set ro.password` with no value clears it (read-only logins
// off); a value equal to the admin or guest password is refused with an Error reply.
// Only the repeater (the observer reports `repeater` too) and the sensor check it on
// login; the room server stores it but never uses it.

describe('ro.password commands', () => {
  it('writes a value as `set ro.password <pw>`', () => {
    expect(roPasswordSetCommand('look')).toBe('set ro.password look')
  })

  it('clears with the bare form when the field is blank', () => {
    expect(roPasswordSetCommand('')).toBe('set ro.password')
    expect(roPasswordSetCommand('   ')).toBe('set ro.password')
  })

  it('caps the field at 15 characters (char ro_password[16])', () => {
    expect(RO_PASSWORD_MAX_LENGTH).toBe(15)
  })

  it('recognises the firmware error reply', () => {
    expect(setReplyError('Error, must differ from admin and guest passwords'))
      .toBe('Error, must differ from admin and guest passwords')
    expect(setReplyError('OK')).toBeNull()
    expect(setReplyError('')).toBeNull()
  })
})

describe('ro.password capability gate', () => {
  it('applies to repeater and sensor on v1.19+', () => {
    expect(varSupported('ro.password', [1, 19, 0], 'repeater')).toBe(true)
    expect(varSupported('ro.password', [1, 20, 1], 'sensor')).toBe(true)
  })

  it('does not apply to room servers or older firmware', () => {
    expect(varSupported('ro.password', [1, 19, 0], 'room_server')).toBe(false)
    expect(varSupported('ro.password', [1, 18, 2], 'repeater')).toBe(false)
  })

  it('leaves other settings ungated by role', () => {
    expect(varSupported('guest.password', [1, 19, 0], 'room_server')).toBe(true)
    expect(varSupported('owner.info', [1, 11, 0], 'repeater')).toBe(false)
  })
})

// ── Hook: read and write over a fake serial CLI ──────────────────────────────

const fake = vi.hoisted(() => ({
  sent: [] as string[],
  replies: {} as Record<string, string>,
}))

vi.mock('../lib/config/serial-cli.js', async () => {
  const actual = await vi.importActual<{ SerialCLI: new (debug: boolean) => object }>('../lib/config/serial-cli.js')
  class FakeCLI extends (actual.SerialCLI as unknown as new (debug: boolean) => { parseVariableResponse: (r: string) => unknown }) {
    lastReplyStyle = 'arrow'
    async connect() { return true }
    async disconnect() {}
    async sendCommand(cmd: string) {
      fake.sent.push(cmd)
      if (cmd in fake.replies) return fake.replies[cmd]
      if (cmd.startsWith('set ')) return 'OK'
      return 'Unknown command'
    }
  }
  return { SerialCLI: FakeCLI }
})

async function connected(role: string, ver: string) {
  fake.replies = {
    ver: `${ver}-dmc (Build: 1 Dec 2026)`,
    'get role': `> ${role}`,
    'get ro.password': '> peek',
    'get guest.password': '> guest',
  }
  const { useSerialDevice } = await import('../hooks/useSerialDevice')
  const hook = renderHook(() => useSerialDevice())
  await act(async () => { await hook.result.current.connect() })
  return hook
}

describe('useSerialDevice with ro.password', () => {
  beforeEach(() => {
    fake.sent = []
    Object.defineProperty(navigator, 'serial', { value: {}, configurable: true })
  })
  afterEach(() => {
    delete (navigator as unknown as Record<string, unknown>).serial
  })

  it('reads the value on a v1.19 repeater', async () => {
    const { result } = await connected('repeater', 'v1.19.0')
    expect(fake.sent).toContain('get ro.password')
    expect(result.current.device?.vars['ro.password']).toBe('peek')
  })

  it('does not ask a room server or older firmware for it', async () => {
    await connected('room_server', 'v1.19.0')
    await connected('repeater', 'v1.18.0')
    expect(fake.sent).not.toContain('get ro.password')
  })

  it('sends the bare clearing form for a blank field', async () => {
    const { result } = await connected('repeater', 'v1.19.0')
    act(() => { result.current.updateDevice({ vars: { ...result.current.device!.vars, 'ro.password': '' } }) })
    fake.sent = []
    await act(async () => { await result.current.setData() })
    expect(fake.sent).toContain('set ro.password')
    expect(fake.sent.filter(c => c.startsWith('set ro.password'))).toEqual(['set ro.password'])
  })

  it('writes a new value', async () => {
    const { result } = await connected('sensor', 'v1.19.0')
    act(() => { result.current.updateDevice({ vars: { ...result.current.device!.vars, 'ro.password': 'look' } }) })
    fake.sent = []
    await act(async () => { await result.current.setData() })
    expect(fake.sent).toContain('set ro.password look')
  })

  it('reports the firmware refusal instead of a silent save', async () => {
    const { result } = await connected('repeater', 'v1.19.0')
    act(() => { result.current.updateDevice({ vars: { ...result.current.device!.vars, 'ro.password': 'guest' } }) })
    fake.replies['set ro.password guest'] = 'Error, must differ from admin and guest passwords'
    let out: Awaited<ReturnType<typeof result.current.setData>>
    await act(async () => { out = await result.current.setData() })
    expect(out!?.errors).toEqual(['ro.password: Error, must differ from admin and guest passwords'])
  })
})

// ── Form: the field shows only where the firmware supports it ────────────────

function device(role: string, version: string): SerialDeviceInfo {
  const vars = { ...DEFAULT_DEVICE_VARS, 'ro.password': 'peek' }
  return { version, clock: '', role, pubKey: '', prvKey: '', password: '', vars, varsDevice: { ...vars } }
}

async function renderForm(d: SerialDeviceInfo) {
  const { default: ConfigForm } = await import('../components/config/ConfigForm')
  const noop = () => {}
  render(
    <ConfigForm
      device={d} busy="" presets={[]} showAdvanced={false} onToggleAdvanced={noop}
      onUpdate={noop} onSave={noop} onSendAdvert={noop} onStartOta={noop} onReboot={noop}
      onFactoryReset={noop} onSyncClock={noop} onSendCommand={async () => ''}
      onExport={noop} onImport={noop} onReadMqtt={async () => {}}
    />,
  )
}

describe('ConfigForm read-only password field', () => {
  it('shows on a v1.19 repeater, capped at 15 characters', async () => {
    await renderForm(device('repeater', 'v1.19.0'))
    const input = screen.getByLabelText('Read-only password') as HTMLInputElement
    expect(input.value).toBe('peek')
    expect(input.maxLength).toBe(15)
  })

  it('is hidden on a room server', async () => {
    await renderForm(device('room_server', 'v1.19.0'))
    expect(screen.queryByLabelText('Read-only password')).toBeNull()
  })

  it('is hidden on v1.18 firmware', async () => {
    await renderForm(device('repeater', 'v1.18.0'))
    expect(screen.queryByLabelText('Read-only password')).toBeNull()
  })
})
