// The command palette: opened with Ctrl+K or "/" (not while typing) or the search field on the home and 404 pages;
// usable with the keyboard alone; results link to a page or a section.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import { setLang } from '../shell/preferences'
import { AppRoutes } from '../App'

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

function Where() {
  const l = useLocation()
  return <span data-testid="where">{l.pathname}{l.search}{l.hash}</span>
}

function renderAt(path = '/') {
  return render(
    <LangProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
        <Where />
      </MemoryRouter>
    </LangProvider>,
  )
}

const dialog = () => screen.queryByRole('dialog', { name: 'Search the toolbox' })
const box = () => screen.getByRole('combobox', { name: 'Search the toolbox' })

describe('opening', () => {
  it('"/" opens it and puts the focus in the field', () => {
    renderAt('/')
    expect(dialog()).toBeNull()
    fireEvent.keyDown(document.body, { key: '/' })
    expect(dialog()).not.toBeNull()
    expect(box()).toHaveFocus()
  })

  it('Ctrl+K opens it', () => {
    renderAt('/')
    fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true })
    expect(dialog()).not.toBeNull()
  })

  it('"/" does not open it while typing in a field', async () => {
    renderAt('/cli-wiki')
    const field = await screen.findByRole('searchbox')
    field.focus()
    fireEvent.keyDown(field, { key: '/' })
    expect(dialog()).toBeNull()
  })

  it('the search field on the home page opens it', () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('button', { name: /Search a page, section or command/ }))
    expect(dialog()).not.toBeNull()
  })

  it('the 404 page has the search field too', () => {
    renderAt('/no-such-page')
    fireEvent.click(screen.getByRole('button', { name: /Search a page, section or command/ }))
    expect(dialog()).not.toBeNull()
  })

  it('adds no control to the shell header', () => {
    renderAt('/')
    const header = within(screen.getByRole('banner'))
    expect(header.queryByRole('button', { name: /search/i })).toBeNull()
    expect(header.queryByRole('searchbox')).toBeNull()
  })
})

describe('using it', () => {
  it('shows pages, then sections, then commands for a query', () => {
    renderAt('/')
    fireEvent.keyDown(document.body, { key: '/' })
    fireEvent.change(box(), { target: { value: 'filter' } })
    const options = screen.getAllByRole('option')
    expect(options.length).toBeGreaterThan(3)
    expect(options[0].textContent).toMatch(/Most used filter commands/)
    expect(options[1].textContent).toMatch(/Packet filter/)
    expect(options[0]).toHaveAttribute('aria-selected', 'true')
    expect(box()).toHaveAttribute('aria-activedescendant', options[0].id)
  })

  it('arrow keys move the choice and Enter opens a section', () => {
    renderAt('/')
    fireEvent.keyDown(document.body, { key: '/' })
    fireEvent.change(box(), { target: { value: 'dry-run' } })
    const options = screen.getAllByRole('option')
    expect(options[0]).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(box(), { key: 'Enter' })
    expect(screen.getByTestId('where').textContent).toBe('/filter-guide#dry-run')
    expect(dialog()).toBeNull()
  })

  it('ArrowDown and ArrowUp wrap around', () => {
    renderAt('/')
    fireEvent.keyDown(document.body, { key: '/' })
    fireEvent.change(box(), { target: { value: 'flash' } })
    const n = screen.getAllByRole('option').length
    expect(n).toBeGreaterThan(1)
    fireEvent.keyDown(box(), { key: 'ArrowUp' })
    expect(screen.getAllByRole('option')[n - 1]).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(box(), { key: 'ArrowDown' })
    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true')
  })

  it('a command result opens the CLI wiki with that command', () => {
    renderAt('/')
    fireEvent.keyDown(document.body, { key: '/' })
    fireEvent.change(box(), { target: { value: 'set wifi.ssid' } })
    const options = screen.getAllByRole('option')
    const idx = options.findIndex(o => o.classList.contains('command'))
    expect(idx).toBeGreaterThanOrEqual(0)
    fireEvent.click(options[idx])
    expect(screen.getByTestId('where').textContent).toMatch(/^\/cli-wiki\?variant=[\w-]+&q=set\+wifi\.ssid|^\/cli-wiki\?variant=[\w-]+&q=set%20wifi\.ssid/)
  })

  it('says so when nothing matches', () => {
    renderAt('/')
    fireEvent.keyDown(document.body, { key: '/' })
    fireEvent.change(box(), { target: { value: 'zzzzqqqq' } })
    expect(screen.getByRole('status').textContent).toMatch(/Nothing found/)
  })

  it('Escape closes it and gives the focus back', () => {
    renderAt('/')
    const trigger = screen.getByRole('button', { name: /Search a page, section or command/ })
    trigger.focus()
    fireEvent.click(trigger)
    expect(dialog()).not.toBeNull()
    fireEvent.keyDown(box(), { key: 'Escape' })
    expect(dialog()).toBeNull()
    expect(trigger).toHaveFocus()
  })

  it('searches in the current language', () => {
    act(() => setLang('nl'))
    renderAt('/')
    fireEvent.keyDown(document.body, { key: '/' })
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'sleutel' } })
    expect(screen.getAllByRole('option')[0].textContent).toMatch(/Sleutel genereren/)
  })
})
