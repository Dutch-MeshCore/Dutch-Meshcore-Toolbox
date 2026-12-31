// The settings page of the observer, and the demo on it (public/observer-demo).
import { describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import ObserverSettingsPage from '../pages/ObserverSettingsPage'

const file = (files: Record<string, unknown>) => Object.values(files)[0] as string
const html = file(import.meta.glob('../../public/observer-demo/index.html', { query: '?raw', import: 'default', eager: true }))
const node = file(import.meta.glob('../../public/observer-demo/node.js', { query: '?raw', import: 'default', eager: true }))

describe('observer settings page', () => {
  it('has a demo of a node on the network and of the first setup, in a frame that cannot reach the toolbox', () => {
    const { container } = render(<LangProvider><MemoryRouter><ObserverSettingsPage /></MemoryRouter></LangProvider>)
    expect(container.querySelector('iframe')).toBeNull()
    const [network, setup] = [...container.querySelector('#try')!.closest('.panel')!.querySelectorAll('button')]
    fireEvent.click(network)
    expect(container.querySelector('iframe')!.getAttribute('src')).toMatch(/observer-demo\/index\.html$/)
    fireEvent.click(setup)
    const frame = container.querySelector('iframe')!
    expect(frame.getAttribute('src')).toMatch(/observer-demo\/index\.html\?setup$/)
    expect(frame.getAttribute('sandbox')).not.toContain('allow-same-origin')
    expect(setup.getAttribute('aria-pressed')).toBe('true')
    // The link opens the same demo; the same button again starts it over.
    expect(screen.getAllByRole('link').some(link => link.getAttribute('href')?.endsWith('observer-demo/index.html?setup'))).toBe(true)
    fireEvent.click(setup)
    expect(container.querySelector('iframe')).not.toBe(frame)
  })
})

describe('observer demo files', () => {
  /** A made-up node as the page sees it. */
  function start(search = '') {
    const page = { name: '', fetch: undefined as unknown as typeof fetch }
    new Function('window', 'location', node)(page, { search, reload() {} })
    const ask = async (path: string, body?: object) => {
      const answer = await page.fetch(path, body && { method: 'POST', body: JSON.stringify(body) })
      return { status: answer.status, ...(await answer.json()) }
    }
    const reqid = '0123456789abcdef'
    const done = async (path: string) => {
      for (;;) {
        const answer = await ask(`${path}?reqid=${reqid}&from=0`)
        if (answer.state === 'done') return answer
      }
    }
    return {
      page, ask,
      save: async (set: object) => { const first = await ask('/api/config', { reqid, set }); return first.status === 202 ? done('/api/config/result') : first },
      run: async (...cmds: string[]) => { await ask('/api/cli', { reqid, cmds }); return (await done('/api/cli/result')).results as { ok: boolean; reply: string }[] },
    }
  }

  it('starts the made-up node before the page of the firmware, and stays out of search engines', () => {
    const script = html.indexOf('<script src="node.js"></script>')
    expect(script).toBeGreaterThan(0)
    expect(script).toBe(html.indexOf('<script'))
    expect(html).toContain('<meta name="robots" content="noindex">')
    expect(html).not.toContain('href="/"')
  })

  it('answers every address that the page asks for', async () => {
    const { ask } = start()
    await ask('/api/login', { password: 'x' })
    const asked = new Set([...html.matchAll(/"(\/api\/[a-z/]+)/g)].map(m => m[1]))
    expect(asked.size).toBeGreaterThan(9)
    for (const path of asked) {
      const answers = [await ask(path), await ask(path, { password: 'x' })]
      expect(answers.some(a => a.error !== 'not found'), path).toBe(true)
    }
  })

  it('keeps the frequency error choice of a broker', async () => {
    expect(html).toContain('.freqerror')
    const { ask, save } = start()
    await ask('/api/login', { password: 'x' })
    expect((await ask('/api/config')).mqtt.slots.map((s: { freqerror: string }) => s.freqerror)).toEqual(Array(6).fill('auto'))
    const result = await save({ 'mqtt2.freqerror': 'on', 'mqtt3.freqerror': 'maybe' })
    expect(result.results.map((r: { reply: string }) => r.reply)).toEqual(['OK - slot 2 freqerror: on', 'Error: use auto, on, or off'])
    expect((await ask('/api/config')).mqtt.slots[1].freqerror).toBe('on')
  })

  it('wants a login, keeps what is saved, and never shows a password', async () => {
    const { page, ask, save } = start()
    expect((await ask('/api/config')).status).toBe(401)
    await ask('/api/login', { password: 'x' })
    const result = await save({ name: 'Dak', 'wifi.pwd': 'geheim123', 'mqtt.iata': 'toolong' })
    expect(result.results.map((r: { reply: string }) => r.reply.slice(0, 5))).toEqual(['OK', 'OK', 'Error'])
    const config = await ask('/api/config')
    expect(config.radio.name).toBe('Dak')
    expect(config.wifi.pwd).toBe('********')
    expect(page.name).toContain('Dak')
    expect(page.name).not.toContain('geheim123')
  })

  it('does not finish the first setup without an admin password', async () => {
    const { ask, save } = start('?setup')
    expect(await ask('/api/status')).toMatchObject({ mode: 'setup', auth: true, needs_setup: true })
    expect((await save({ 'wifi.ssid': 'Thuisnet' })).error).toContain('admin password')
    expect((await save({ 'wifi.ssid': 'Thuisnet', password: 'x' })).all_ok).toBe(true)
  })

  it('knows the commands and settings that the command line of the page offers', async () => {
    const { ask, run } = start()
    await ask('/api/login', { password: 'x' })
    const list = (name: string) => new Function(`return ${html.match(new RegExp(`var ${name}=(\\[[\\s\\S]*?\\n\\]);`))![1]}`)() as [string, string, number?][]
    const commands = [
      ...list('CLI_VERBS').map(([command]) => command).filter(command => !command.endsWith(' ') && !/^(stop webconfig|reboot|clkreboot|poweroff|shutdown|erase)$/.test(command)),
      ...list('CLI_KEYS').filter(([, , mode]) => mode !== 2).map(([key]) => `get ${key}`),
    ]
    const unknown: string[] = []
    for (let i = 0; i < commands.length; i += 8) {
      const part = commands.slice(i, i + 8)
      ;(await run(...part)).forEach(({ reply }, n) => { if (/^(Unknown command|\?\?)/.test(reply)) unknown.push(part[n]) })
    }
    expect(unknown).toEqual([])
  }, 60_000)
})
