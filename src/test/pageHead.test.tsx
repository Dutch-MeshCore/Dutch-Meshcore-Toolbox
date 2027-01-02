// One page head on every page: eyebrow (the section from the menu), h1 (the menu label), a lead.
// The h1, the menu label and the document title are the same words, in every language.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import { setLang } from '../shell/preferences'
import { AppRoutes } from '../App'
import { NAV, routeInfo, say } from '../shell/nav'
import { SITE_NAME } from '../shell/strings'
import type { Lang } from '../i18n'

// The tool pages (menu item id per route) and the home page.
const PAGES: [string, string][] = [
  ['/getting-started', 'guide-start'],
  ['/flasher', 'fw-flasher'],
  ['/flasher-fuota', 'fw-fuota'],
  ['/companion-web-test', 'fw-companion-web'],
  ['/rx-fix-test', 'fw-rx-fix'],
  ['/changelog', 'fw-changelog'],
  ['/usb-config', 'guide-repeater'],
  ['/observer-settings', 'guide-observer'],
  ['/keygen', 'guide-keygen'],
  ['/channel-browser', 'guide-channels'],
  ['/filter-guide', 'guide-filter'],
  ['/filter-commands', 'guide-filter-commands'],
  ['/mesh-photos', 'guide-photos'],
  ['/filter-cli', 'guide-filter-cli'],
  ['/mqtt-cli', 'guide-mqtt'],
  ['/mcmqtt-toml', 'guide-bridge'],
  ['/fleet-jobs', 'guide-fleet'],
  ['/cli-wiki', 'guide-cli'],
  ['/connected-projects', 'con-projects'],
]
const LANGS: Lang[] = ['nl', 'en', 'de']
const EMOJI = /\p{Extended_Pictographic}/u

function menuItem(id: string) {
  for (const p of NAV.primary) {
    const hit = (p.children ?? []).find((c) => c.id === id)
    if (hit) return { item: hit, section: p }
  }
  throw new Error(`no menu item ${id}`)
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline in tests'))))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function renderAt(path: string) {
  return render(
    <LangProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </LangProvider>,
  )
}

describe.each(LANGS)('page head (%s)', (lang) => {
  beforeEach(() => { act(() => setLang(lang)) })

  it.each(PAGES)('%s: eyebrow, h1 and lead come from the menu', async (path, id) => {
    const { item, section } = menuItem(id)
    renderAt(path)
    const main = within(screen.getByRole('main'))
    const h1 = await main.findByRole('heading', { level: 1 })
    expect(main.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(h1.textContent).toBe(say(item.label, lang))
    expect(h1.textContent).not.toMatch(EMOJI)
    expect(document.title).toBe(`${say(item.label, lang)} | ${SITE_NAME}`)
    const head = h1.closest('.page-head') as HTMLElement
    expect(head).not.toBeNull()
    expect(head.querySelector('.eyebrow')?.textContent).toBe(say(section.label, lang))
    expect((head.querySelector('p.lead')?.textContent ?? '').length).toBeGreaterThan(10)
    // The head is the first thing in the page.
    expect(screen.getByRole('main').querySelector('h1')).toBe(h1)
  })

  it('the home page head is the site name with the community line', async () => {
    renderAt('/')
    const h1 = await screen.findByRole('heading', { level: 1 })
    expect(h1.textContent).toBe(SITE_NAME)
    expect(document.title).toBe(SITE_NAME)
    const head = h1.closest('.page-head') as HTMLElement
    expect(head.querySelector('.eyebrow')?.textContent).toBe(say(NAV.disclaimer.label, lang))
    expect((head.querySelector('p.lead')?.textContent ?? '').length).toBeGreaterThan(10)
  })
})

describe('page width', () => {
  it('content pages share one wrapper; only the channel browser and the flasher may be wider', async () => {
    act(() => setLang('en'))
    const widths = new Map<string, string>()
    for (const [path] of PAGES) {
      const { unmount } = renderAt(path)
      await screen.findByRole('heading', { level: 1 })
      const wrap = screen.getByRole('main').querySelector('.page-head')?.parentElement as HTMLElement
      expect(wrap, path).not.toBeNull()
      expect(wrap.classList.contains('page'), path).toBe(true)
      widths.set(path, wrap.classList.contains('page-wide') ? 'wide' : 'content')
      unmount()
    }
    const wide = [...widths].filter(([, w]) => w === 'wide').map(([p]) => p).sort()
    expect(wide.every((p) => ['/channel-browser', '/flasher'].includes(p))).toBe(true)
  })

  it('routeInfo gives the page, not the primary link, for the shared route', () => {
    expect(routeInfo('/getting-started').item?.id).toBe('guide-start')
  })
})
