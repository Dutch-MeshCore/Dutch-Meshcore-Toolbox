// Section ids and "#" links, "#/route#section" scrolling, the "On this page" list, and views in the URL query.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import { setLang } from '../shell/preferences'
import { AppRoutes } from '../App'
import { sectionsOf } from '../components/search/pageSections'

let scrollIntoView: ReturnType<typeof vi.fn>

beforeEach(() => {
  scrollIntoView = vi.fn()
  Element.prototype.scrollIntoView = scrollIntoView as unknown as typeof Element.prototype.scrollIntoView
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline in tests'))))
  act(() => setLang('en'))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function Where() {
  const l = useLocation()
  return <span data-testid="where">{l.pathname}{l.search}{l.hash}</span>
}

function renderAt(path: string) {
  return render(
    <LangProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
        <Where />
      </MemoryRouter>
    </LangProvider>,
  )
}

describe('section ids', () => {
  it.each(['/getting-started', '/filter-guide', '/mqtt-cli', '/mcmqtt-toml'])(
    '%s: every listed section has a heading with that id and a "#" link', async (route) => {
      renderAt(route)
      await screen.findByRole('heading', { level: 1 })
      const sections = sectionsOf(route, 'en')
      expect(sections.length).toBeGreaterThan(2)
      for (const s of sections) {
        const el = document.getElementById(s.id)
        expect(el, `${route}#${s.id}`).not.toBeNull()
        expect(el?.tagName).toMatch(/^H[23]$/)
        const link = el?.querySelector('a.section-anchor') as HTMLAnchorElement
        expect(link.getAttribute('href')).toBe(`${route}#${s.id}`)
      }
    })

  it('ids do not change with the language', async () => {
    const ids = (lang: 'nl' | 'en' | 'de') => sectionsOf('/filter-guide', lang).map(s => s.id)
    expect(ids('nl')).toEqual(ids('en'))
    expect(ids('de')).toEqual(ids('en'))
  })

  it('clicking the "#" link scrolls to the section and puts it in the URL', async () => {
    renderAt('/filter-guide')
    const heading = await screen.findByRole('heading', { level: 2, name: /What the filter does/ })
    scrollIntoView.mockClear()
    fireEvent.click(within(heading).getByRole('link'))
    expect(screen.getByTestId('where').textContent).toBe('/filter-guide#what')
    expect(scrollIntoView).toHaveBeenCalled()
  })

  it('a URL with a section scrolls to it on load', async () => {
    renderAt('/filter-guide#dry-run')
    await screen.findByRole('heading', { level: 1 })
    const target = document.getElementById('dry-run') as HTMLElement
    expect(target).not.toBeNull()
    expect(scrollIntoView.mock.contexts).toContain(target)
  })
})

describe('On this page', () => {
  it('lists the sections of a page with four or more, as links to them', async () => {
    renderAt('/getting-started')
    const nav = await screen.findByRole('navigation', { name: 'On this page' })
    const links = within(nav).getAllByRole('link')
    expect(links).toHaveLength(sectionsOf('/getting-started', 'en').length)
    expect(links[0].getAttribute('href')).toBe("/getting-started#what")
  })

  it('is not shown on a page with fewer than four sections', async () => {
    renderAt('/mqtt-cli')
    await screen.findByRole('heading', { level: 1 })
    expect(sectionsOf('/mqtt-cli', 'en').length).toBeLessThan(4)
    expect(screen.queryByRole('navigation', { name: 'On this page' })).toBeNull()
  })
})

describe('views in the URL', () => {
  it('CLI wiki: variant and query come from the URL and go back into it', async () => {
    renderAt('/cli-wiki?variant=dmc-mqtt&q=wifi')
    const tab = await screen.findByRole('tab', { selected: true })
    expect(tab.textContent).toMatch(/Observer|MQTT/i)
    const search = screen.getByRole('searchbox') as HTMLInputElement
    expect(search.value).toBe('wifi')
    fireEvent.change(search, { target: { value: 'region' } })
    expect(screen.getByTestId('where').textContent).toContain('q=region')
    expect(screen.getByTestId('where').textContent).toContain('variant=dmc-mqtt')
    fireEvent.click(screen.getAllByRole('tab')[0])
    expect(screen.getByTestId('where').textContent).not.toContain('variant=')
  })

  it('changelog: the tab comes from the URL and goes back into it', async () => {
    renderAt('/changelog?tab=toolbox')
    const tabs = await screen.findAllByRole('tab')
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(tabs[0])
    expect(screen.getByTestId('where').textContent).toBe('/changelog')
  })
})
