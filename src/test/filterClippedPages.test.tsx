import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, configure, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import FilterTemplatesPage from '../pages/FilterTemplatesPage'
import FilterGuidePage from '../pages/FilterGuidePage'
import UsbConfigPage from '../pages/UsbConfigPage'
import { useSerialDevice } from '../hooks/useSerialDevice'
import { defaultFilterSettings, serializeFilterSettings, type FilterSettings } from '../lib/config/filterCommands'
import { LangProvider } from '../hooks/useLang'

// The pages and the hook against a node whose filter lists do not fit one reply.
// Reading a node takes about a hundred fake replies, which is slow on a busy machine.
vi.setConfig({ testTimeout: 60_000 })
configure({ asyncUtilTimeout: 20_000 })

const fake = vi.hoisted(() => ({ sent: [] as string[], replies: {} as Record<string, string> }))

vi.mock('../lib/config/serial-cli.js', async () => {
  const actual = await vi.importActual<{ SerialCLI: new (debug: boolean) => object }>('../lib/config/serial-cli.js')
  class FakeCLI extends (actual.SerialCLI as unknown as new (debug: boolean) => object) {
    lastReplyStyle = 'arrow'
    async connect() { return true }
    async disconnect() {}
    async sendCommand(cmd: string) {
      fake.sent.push(cmd)
      if (cmd in fake.replies) return fake.replies[cmd]
      if (cmd.startsWith('set ')) return 'OK'
      return cmd.startsWith('filter') ? '> Filter: command error' : 'Unknown command'
    }
  }
  return { SerialCLI: FakeCLI }
})

const WHOLE = '#a (A3),#b (5F)'
beforeEach(() => {
  localStorage.setItem('meshcore-lang', 'en')
  fake.sent = []
  fake.replies = {
    ver: 'v1.19.0.1-dmc (Build: 1 Dec 2026)',
    'get role': '> repeater',
    'filter': '> Filter off: Blocked [ Hops: 0 | Rate: 0 | Channel: 0 | Hash: 0 | Malformed: 0 ]',
    'filter channel list': '#a (A3),#b (5F)..',
    'filter sender list': 'None',
    'filter text list': 'None',
  }
  Object.defineProperty(navigator, 'serial', { value: {}, configurable: true })
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({}), text: async () => '{"templates":[]}' })))
})
afterEach(() => {
  vi.unstubAllGlobals()
  delete (navigator as unknown as Record<string, unknown>).serial
})

/** A profile with other channels than the node has. */
function profile(): FilterSettings {
  const s = defaultFilterSettings()
  s.enabled = true
  s.channels = ['#c']
  s.malformed = true
  return s
}
const backup = (filter: unknown) => JSON.stringify({ vars: {}, filter })

describe('a backup import next to a clipped list', () => {
  async function connected() {
    const hook = renderHook(() => useSerialDevice())
    await act(async () => { await hook.result.current.connect() })
    return hook
  }

  it('keeps the list of the node, reports it and saves the rest', async () => {
    const { result } = await connected()
    expect(result.current.device!.filter!.clipped).toEqual(['channels'])
    let skipped: ReturnType<typeof result.current.importFromJson> = null
    act(() => { skipped = result.current.importFromJson(backup(profile())) })
    expect(skipped).toEqual({ lists: ['channels'], rates: [], kept: ['enabled'] })
    expect(result.current.device!.filter!.channels).toEqual(['#a', '#b'])
    fake.sent = []
    await act(async () => { await result.current.setData() })
    expect(fake.sent).toContain('filter malformed on')
    expect(fake.sent).not.toContain('filter on')
    expect(fake.sent.filter(c => /^filter channel (add|remove)/.test(c))).toEqual([])
  })

  it('does not take block rules whose exceptions the backup has only in part', async () => {
    fake.replies['filter channel list'] = WHOLE
    const { result } = await connected()
    const cut = profile()
    cut.senders = [{ pattern: '*', secs: 0, prob: 100 }]
    cut.allows = [{ sender: 'Alice', channel: '' }]
    cut.clipped = ['allows']
    act(() => { expect(result.current.importFromJson(backup(cut))).toMatchObject({ lists: ['allows'], kept: ['senders'] }) })
    fake.sent = []
    await act(async () => { await result.current.setData() })
    expect(fake.sent).toContain('filter channel add #c')
    expect(fake.sent.filter(c => /^filter (sender|allow) add/.test(c))).toEqual([])
  })

  it('returns null without a device', () => {
    expect(renderHook(() => useSerialDevice()).result.current.importFromJson(backup(profile()))).toBeNull()
  })
})

const show = (page: React.ReactNode) => render(<LangProvider><MemoryRouter>{page}</MemoryRouter></LangProvider>)
const note = () => screen.queryByText(/^(Packet filter: )?.*Skipped, because only part/)

describe('the note of an import', () => {
  it('goes away on USB Setup once the node is read again', async () => {
    const { container } = show(<UsbConfigPage />)
    fireEvent.click(screen.getByRole('button', { name: /connect/i }))
    const input = await waitFor(() => {
      const el = container.querySelector<HTMLInputElement>('input[type="file"][accept*="json"]')
      if (!el) throw new Error('not connected yet')
      return el
    })
    fireEvent.change(input, { target: { files: [new File([backup(profile())], 'b.json')] } })
    await waitFor(() => expect(note()).not.toBeNull())
    fireEvent.click(screen.getAllByRole('button', { name: /save settings/i })[0])
    await waitFor(() => expect(note()).toBeNull())
  })

  it('goes away on the filter guide once the node is read again', async () => {
    show(<FilterGuidePage />)
    fireEvent.click(screen.getByRole('button', { name: /connect/i }))
    fireEvent.change(await screen.findByPlaceholderText(/paste shared settings/i), { target: { value: serializeFilterSettings(profile()) } })
    fireEvent.click(screen.getByRole('button', { name: 'Load' }))
    expect(note()).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /re-?read/i }))
    await waitFor(() => expect(note()).toBeNull())
  })
})

describe('the OTA button of USB Setup', () => {
  async function start(reply: string) {
    fake.replies['start ota'] = reply
    show(<UsbConfigPage />)
    fireEvent.click(screen.getByRole('button', { name: /connect/i }))
    fireEvent.click(await screen.findByRole('button', { name: 'Start OTA' }))
    await waitFor(() => expect(document.querySelector('.toast')).not.toBeNull())
    return document.querySelector('.toast')!.textContent
  }

  // The refusals of ESP32Board.cpp, CommonCLI.cpp and stock firmware without the command.
  it.each([
    'Error: set an admin password first', 'Error: single app slot build; update over USB', 'Error',
    'ERR: usage start ota [ap]', 'Unknown command',
  ])('shows the refusal %j', async reply => {
    expect(await start(reply)).toBe(reply)
  })

  it.each(['Started: http://192.168.4.1/update', 'OK - mac: AA:BB:CC:DD:EE:FF', 'OK: 0x1234abcd', '> OK', ''])('reports a start for %j', async reply => {
    expect(await start(reply)).toBe('OTA update started')
  })
})

describe('saving the filter of a radio as a template', () => {
  async function open() {
    show(<FilterTemplatesPage />)
    fireEvent.click(await screen.findByRole('button', { name: /connect/i }))
    await screen.findByRole('button', { name: 'Download template' })
  }

  it('says which lists the template does not have whole', async () => {
    fake.replies['filter rate'] = '[TYPE: LIMIT,SECS,SOFT]\n00: 5,60,0..'
    await open()
    expect(screen.getByText(/template does not have them whole/).textContent).toMatch(/Blocked channels, Rate limits \(.*CONTROL/)
  })

  it('says nothing when every list was read whole', async () => {
    fake.replies['filter channel list'] = WHOLE
    await open()
    expect(screen.queryByText(/template does not have them whole/)).toBeNull()
  })
})
