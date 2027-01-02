// Loading somebody's filter file and sending it to a repeater, from the page to the serial port.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { configure, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import FilterTemplatesPage from '../pages/FilterTemplatesPage'
import FilterCliPage from '../pages/FilterCliPage'
import { defaultFilterSettings, serializeFilterSettings } from '../lib/config/filterCommands'

vi.setConfig({ testTimeout: 15_000 })
configure({ asyncUtilTimeout: 3_000 })

// A repeater with v1.19.0 rules: on/off, dry-run, malformed and text rules, which it keeps.
const node = vi.hoisted(() => ({ on: false, dry: false, malformed: false, texts: [] as string[], sent: [] as string[], silent: '' }))
vi.mock('../lib/config/serial-cli.js', () => ({
  SerialCLI: class {
    async connect() { return true }
    async disconnect() {}
    async sendCommand(cmd: string) {
      node.sent.push(cmd)
      if (cmd === node.silent) throw new Error(`Command timeout: ${cmd}`)
      const add = /^filter text add (\S+)$/.exec(cmd)
      if (add) {
        if (add[1].length > 23) return '> Filter: error <pattern> max 23 chars'
        node.texts.push(add[1])
        return `> Filter: text ${add[1]} added`
      }
      const flag = /^filter (dryrun |malformed |)(on|off)$/.exec(cmd)
      if (flag) {
        node[flag[1] === 'dryrun ' ? 'dry' : flag[1] === 'malformed ' ? 'malformed' : 'on'] = flag[2] === 'on'
        return '> Filter: OK'
      }
      switch (cmd) {
        case 'filter': return `> Filter ${node.on ? 'on' : 'off'}: Blocked [ Hops: 0 | Rate: 0 | Channel: 0 | Hash: 0 | Malformed: 0 ]${node.dry ? ' (dry-run)' : ''}`
        case 'filter dryrun': return `> Filter: dry-run ${node.dry ? 'on' : 'off'}`
        case 'filter malformed': return `> Filter: malformed scan ${node.malformed ? 'on' : 'off'}`
        case 'filter text list': return node.texts.map(t => `${t} block`).join(',') || 'None'
        case 'filter sender list': case 'filter watch list': case 'filter path list': case 'filter channel list': return 'None'
        default: return '> Filter: command error'
      }
    }
  },
}))

beforeEach(() => {
  localStorage.setItem('meshcore-lang', 'en')
  Object.assign(node, { on: false, dry: false, malformed: false, texts: [], sent: [], silent: '' })
  Object.defineProperty(navigator, 'serial', { value: {}, configurable: true })
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({}), text: async () => '{"templates":[]}' })))
})
afterEach(() => {
  vi.unstubAllGlobals()
  delete (navigator as unknown as Record<string, unknown>).serial
})

const rule = (pattern: string) => ({ pattern, secs: 0, prob: 100 })
const shared = (texts: string[]) => serializeFilterSettings({ ...defaultFilterSettings(), enabled: true, malformed: true, texts: texts.map(rule) })
const show = (page: React.ReactNode) => render(<LangProvider><MemoryRouter>{page}</MemoryRouter></LangProvider>)

function loadFile(container: HTMLElement, text: string, name = 'from-rj.json') {
  const input = container.querySelector<HTMLInputElement>('input[type="file"]')!
  fireEvent.change(input, { target: { files: [new File([text], name)] } })
}

async function startImport(texts: string[], dryFirst = true) {
  const { container } = show(<FilterTemplatesPage />)
  fireEvent.click(screen.getByRole('button', { name: /connect over usb/i }))
  await screen.findByText(/^Connected\./)
  loadFile(container, shared(texts))
  await screen.findByRole('heading', { name: /^from-rj/ })
  fireEvent.click(screen.getByRole('button', { name: 'Import to radio' }))
  if (!dryFirst) fireEvent.click(screen.getByRole('checkbox', { name: /dry run first/i }))
  node.sent = []
  fireEvent.click(screen.getByRole('button', { name: /^Send \d+ commands/ }))
}

describe('loading a file', () => {
  it('takes a file of the command generator on the templates page', async () => {
    const { container } = show(<FilterTemplatesPage />)
    loadFile(container, shared(['spam']))
    expect(await screen.findByRole('heading', { name: /^from-rj/ })).toBeInTheDocument()
    expect(screen.getByText('filter text add spam')).toBeInTheDocument()
    expect(screen.queryByText(/required/)).toBeNull()
  })

  it('lists what it left out of the file, and why', async () => {
    const { container } = show(<FilterTemplatesPage />)
    loadFile(container, JSON.stringify({ enabled: true, texts: [rule('koop nu'), rule('ok')], channels: ['bots'] }))
    const list = (await screen.findByText(/left out/i)).closest('.note')!
    expect(list.textContent).toMatch(/koop nu.*\\s/)
    expect(list.textContent).toMatch(/bots.*#/)
    expect(list.querySelectorAll('li')).toHaveLength(2)
  })

  it('says what is wrong with a file it cannot read', async () => {
    const { container } = show(<FilterTemplatesPage />)
    loadFile(container, '{oops')
    expect((await screen.findByRole('alert')).textContent).toMatch(/not valid JSON/i)
  })

  it('takes a template in "Share settings" of the command generator, with the same list', async () => {
    show(<FilterCliPage />)
    const template = { type: 'dmc-filter-template', version: 1, id: 'x', name: 'X', settings: { enabled: true, texts: [rule('spam'), rule('koop nu')] } }
    fireEvent.change(screen.getByPlaceholderText(/paste shared settings/i), { target: { value: JSON.stringify(template) } })
    fireEvent.click(screen.getByRole('button', { name: 'Load' }))
    expect(await screen.findByText('filter text add spam')).toBeInTheDocument()
    expect(screen.getByText(/left out/i).closest('.note')!.textContent).toMatch(/koop nu/)
  })
})

describe('sending it', () => {
  it('confirms that the radio has everything, warns that dry-run is on and can end it', async () => {
    await startImport(['spam'])
    expect(await screen.findByText(/all settings are on the radio/i)).toBeInTheDocument()
    expect(screen.getByText(/dry-run is on/i).textContent).toMatch(/blocks nothing/i)
    fireEvent.click(screen.getByRole('button', { name: /switch dry-run off/i }))
    await waitFor(() => expect(screen.queryByText(/dry-run is on/i)).toBeNull())
    expect(node.dry).toBe(false)
    expect(node.on).toBe(true)
  })

  it('goes on after a command without an answer and names the one the radio misses', async () => {
    node.silent = 'filter text add two'
    await startImport(['one', 'two', 'three'], false)
    const note = (await screen.findByText(/not everything is on the radio/i)).closest('[role="alert"]')!
    expect(note.querySelectorAll('li')).toHaveLength(1)
    expect(note.textContent).toMatch(/filter text add two.*no answer/i)
    expect(node.texts).toEqual(['one', 'three'])
    expect(node.on).toBe(true)
  })

  it('sends only what is missing the second time', async () => {
    node.silent = 'filter text add two'
    await startImport(['one', 'two'], false)
    await screen.findByText(/not everything is on the radio/i)
    node.silent = ''
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    node.sent = []
    fireEvent.click(screen.getByRole('button', { name: /^Send 1 command/ }))
    expect(await screen.findByText(/all settings are on the radio/i)).toBeInTheDocument()
    expect(node.sent[0]).toBe('filter text add two')
  })

  it('warns beforehand for a pattern this firmware cannot use, and shows the refusal afterwards', async () => {
    const { container } = show(<FilterTemplatesPage />)
    fireEvent.click(screen.getByRole('button', { name: /connect over usb/i }))
    await screen.findByText(/^Connected\./)
    loadFile(container, shared(['[0-9]{4}', 'goedemorgen_allemaal_weer']))
    fireEvent.click(await screen.findByRole('button', { name: 'Import to radio' }))
    expect(screen.getByText(/older than v1\.19\.0\.1/i).closest('.note')!.textContent).toContain('[0-9]{4}')
    expect(screen.getByText(/15 characters/i).closest('.note')!.textContent).toContain('goedemorgen_allemaal_weer')
    fireEvent.click(screen.getByRole('button', { name: /^Send \d+ commands/ }))
    const note = (await screen.findByText(/not everything is on the radio/i)).closest('[role="alert"]')!
    expect(note.textContent).toContain('max 23 chars')
  })
})
