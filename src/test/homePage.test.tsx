// The home page by intent: cards that mirror the menu sections and cover every tool, the data panels with
// their "checked on" line, the firmware date on the flasher and the note when the channel list is a sample.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import { setLang } from '../shell/preferences'
import { AppRoutes } from '../App'
import { NAV, routeOf, say, type NavChild } from '../shell/nav'
import type { Lang } from '../i18n'

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline in tests'))))
  act(() => setLang('en'))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function renderAt(path: string) {
  return render(<LangProvider><MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter></LangProvider>)
}

/** The tools the home page must offer: every child of the sections that have a group list, except Community. */
const CARD_SECTIONS = NAV.primary.filter(p => p.groups && p.id !== 'community')
const CARD_ITEMS = CARD_SECTIONS.flatMap(p => (p.children ?? []) as NavChild[])

describe.each(['nl', 'en', 'de'] as Lang[])('home page cards (%s)', (lang) => {
  beforeEach(() => { act(() => setLang(lang)) })

  it('has a section per menu section, with the menu section name', () => {
    renderAt('/')
    const main = within(screen.getByRole('main'))
    for (const p of CARD_SECTIONS) {
      expect(main.getByRole('heading', { level: 2, name: say(p.label, lang) })).toBeInTheDocument()
    }
  })

  it('has a card for every tool of those sections: label and sub from the menu, linking to the page', () => {
    renderAt('/')
    const main = screen.getByRole('main')
    for (const item of CARD_ITEMS) {
      const route = routeOf(item)
      const href = route ?? item.href
      const card = [...main.querySelectorAll<HTMLAnchorElement>('a.tool-card')].find(a => a.getAttribute('href') === href)
      expect(card, item.id).toBeTruthy()
      expect(card?.querySelector('.tool-name')?.textContent).toBe(say(item.label, lang))
      expect(card?.querySelector('.tool-desc')?.textContent).toBe(say(item.sub, lang))
    }
  })
})

describe('home page content', () => {
  it('covers the filter pages, the CLI wiki and the changelog', () => {
    renderAt('/')
    const hrefs = [...screen.getByRole('main').querySelectorAll('a.tool-card')].map(a => a.getAttribute('href'))
    for (const r of ['/filter-commands', '/filter-guide', '/filter-cli', '/cli-wiki', '/changelog']) expect(hrefs).toContain(r)
  })

  it('has no "New here" button row and no decorative image with alt text', () => {
    renderAt('/')
    const main = screen.getByRole('main')
    expect(main.querySelector('.start-panel')).toBeNull()
    for (const img of main.querySelectorAll('img')) expect(img.getAttribute('alt')).toBe('')
  })

  it('keeps the radio, collector and links panels', () => {
    renderAt('/')
    const main = within(screen.getByRole('main'))
    expect(main.getByText('NL Radio Settings')).toBeInTheDocument()
    expect(main.getByText('869.618 MHz')).toBeInTheDocument()
    expect(main.getAllByText('collector1.dutchmeshcore.nl').length).toBeGreaterThan(0)
    expect(main.getByText('Useful links', { selector: 'summary span' })).toBeInTheDocument()
  })

  it('says when the facts were checked, in the chosen language', () => {
    renderAt('/')
    const lines = [...screen.getByRole('main').querySelectorAll('.freshness')].map(e => e.textContent)
    expect(lines.length).toBeGreaterThanOrEqual(3)
    for (const l of lines) expect(l).toMatch(/^Checked on (1 December 2026|2 January 2027)$/)
    cleanup()
    act(() => setLang('nl'))
    renderAt('/')
    expect(screen.getByRole('main').querySelector('.freshness')?.textContent).toBe('Gecontroleerd op 1 december 2026')
  })
})

describe('other pages say how fresh their data is', () => {
  it('the connected projects, MQTT and bridge pages have a "checked on" line', async () => {
    for (const path of ['/connected-projects', '/mqtt-cli', '/mcmqtt-toml']) {
      const { unmount } = renderAt(path)
      await screen.findByRole('heading', { level: 1 })
      expect(screen.getByRole('main').querySelector('.freshness')?.textContent, path).toMatch(/^Checked on \d+ \w+ 20\d\d$/)
      unmount()
    }
  })

  it('the flasher shows the date of the firmware lists', async () => {
    const list = (generated: string) => ({
      generated, staticPath: '', role: {}, notice: {}, maker: { m: { name: 'Maker' } },
      device: [{ maker: 'm', class: 'community', name: 'Board', type: 'esp32', firmware: [] }],
    })
    vi.stubGlobal('fetch', vi.fn(async (url: string) => ({
      ok: true,
      json: async () => (url.includes('dmc-firmware') ? list('2026-12-01T22:00:25.550Z') : list('2026-11-30T10:00:00.000Z')),
    })))
    renderAt('/flasher')
    expect(await screen.findByText('Firmware lists updated on 30 November 2026')).toBeInTheDocument()
  })
})

describe('channel browser, sample data', () => {
  it('says so, with the date, when it shows the committed sample', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url === '/channels-data') return { ok: false, status: 502, json: async () => ({}) }
      return { ok: true, json: async () => [{ channel: '#amsterdam', channel_hash: 'a'.repeat(32), scopes: ['nl'], countries: ['Netherlands'], regions: [], last_seen: '2026-08-09T00:00:00Z', message_amount: 3 }] }
    }))
    renderAt('/channel-browser')
    const note = await screen.findByRole('note')
    expect(note.textContent).toBe('This is sample data from 9 August 2026, not the live list. The live feed could not be reached.')
  })

  it('shows no note for live data', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => [{ channel: '#amsterdam', channel_hash: 'a'.repeat(32), scopes: ['nl'], countries: ['Netherlands'], regions: [], last_seen: '2026-08-09T00:00:00Z', message_amount: 3 }],
    })))
    renderAt('/channel-browser')
    await screen.findAllByText('#amsterdam')
    expect(screen.queryByRole('note')).toBeNull()
  })
})
