// The shell's behaviour, ported from the vendored src/shell/shell.js: disclosures for the nav sections,
// ARIA menus for theme and language, the drawer, the current-page marks.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import { setLang, setMode } from '../shell/preferences'
import ShellLayout from '../components/layout/ShellLayout'

function renderShell(path = '/') {
  return render(
    <LangProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<ShellLayout />}>
            <Route path="*" element={<button>in page</button>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </LangProvider>
  )
}

const header = () => within(screen.getByRole('banner'))
const drawer = () => document.getElementById('dmc-drawer') as HTMLElement
const trigger = (name: RegExp | string) => header().getByRole('button', { name })
const expanded = (el: HTMLElement) => el.getAttribute('aria-expanded')

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  act(() => { setLang('en'); setMode('system') })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('nav sections (disclosure)', () => {
  it('names the panel it controls and starts closed', () => {
    renderShell()
    const firmware = trigger(/^firmware/i)
    expect(expanded(firmware)).toBe('false')
    expect(firmware).toHaveAttribute('aria-controls', 'dmc-dd-firmware')
    expect(document.getElementById('dmc-dd-firmware')).not.toBeNull()
  })

  it('opens on click, closes on a second click', () => {
    renderShell()
    const firmware = trigger(/^firmware/i)
    fireEvent.click(firmware)
    expect(expanded(firmware)).toBe('true')
    expect(firmware.parentElement).toHaveClass('dd', 'open')
    fireEvent.click(firmware)
    expect(expanded(firmware)).toBe('false')
    expect(firmware.parentElement).not.toHaveClass('open')
  })

  it('opening one closes the other', () => {
    renderShell()
    fireEvent.click(trigger(/^firmware/i))
    fireEvent.click(trigger(/^guides/i))
    expect(expanded(trigger(/^firmware/i))).toBe('false')
    expect(expanded(trigger(/^guides/i))).toBe('true')
  })

  it('Escape closes it and returns focus to the trigger', () => {
    renderShell()
    const guides = trigger(/^guides/i)
    fireEvent.click(guides)
    const link = header().getByRole('link', { name: /generate a key/i })
    link.focus()
    fireEvent.keyDown(link, { key: 'Escape' })
    expect(expanded(guides)).toBe('false')
    expect(guides).toHaveFocus()
  })

  it('a click outside closes it', () => {
    renderShell()
    const guides = trigger(/^guides/i)
    fireEvent.click(guides)
    fireEvent.click(screen.getByRole('button', { name: 'in page' }))
    expect(expanded(guides)).toBe('false')
  })

  it('a click inside the panel keeps it open', () => {
    renderShell()
    const guides = trigger(/^guides/i)
    fireEvent.click(guides)
    fireEvent.click(document.querySelector('#dmc-dd-guides .mega-head') as HTMLElement)
    expect(expanded(guides)).toBe('true')
  })

  it('closes when focus moves out of it', () => {
    renderShell()
    const guides = trigger(/^guides/i)
    fireEvent.click(guides)
    const link = header().getByRole('link', { name: /generate a key/i })
    link.focus()
    fireEvent.blur(link, { relatedTarget: screen.getByRole('button', { name: 'in page' }) })
    expect(expanded(guides)).toBe('false')
  })

  it('closes on a route change', () => {
    renderShell()
    const guides = trigger(/^guides/i)
    fireEvent.click(guides)
    fireEvent.click(header().getByRole('link', { name: /generate a key/i }))
    expect(expanded(trigger(/^guides/i))).toBe('false')
  })
})

describe('current page', () => {
  it('marks the current link with aria-current="page" and its section with "true"', () => {
    renderShell('/keygen')
    expect(header().getByRole('link', { name: /generate a key/i })).toHaveAttribute('aria-current', 'page')
    expect(trigger(/^guides/i)).toHaveAttribute('aria-current', 'true')
    expect(trigger(/^firmware/i)).not.toHaveAttribute('aria-current')
    expect(header().getByRole('link', { name: /^flash/i })).not.toHaveAttribute('aria-current')
  })

  it('shows the section next to the brand mark', () => {
    renderShell('/keygen')
    expect(document.querySelector('.brand .brand-sub')).toHaveTextContent('Guides')
  })

  it('shows no section on the home page', () => {
    renderShell('/')
    expect(document.querySelector('.brand .brand-sub')).toBeNull()
    expect(header().getByRole('link', { name: 'DutchMeshCore Toolbox' })).toHaveAttribute('href', '/')
  })

  it('treats the serial console as its own page', () => {
    renderShell('/flasher?console=1')
    expect(header().getByRole('link', { name: /serial console/i })).toHaveAttribute('aria-current', 'page')
    expect(header().getByRole('link', { name: /^flash/i })).not.toHaveAttribute('aria-current')
  })

  it('keeps the old menu targets reachable', () => {
    renderShell()
    expect(header().getByRole('link', { name: /serial console/i })).toHaveAttribute('href', '/flasher?console=1')
    expect(header().getByRole('link', { name: /set up a repeater/i })).toHaveAttribute('href', '/usb-config')
    expect(header().getByRole('link', { name: /triangulator/i })).toHaveAttribute('href', 'https://triangulator.dutchmeshcore.nl/')
    const discord = header().getAllByRole('link', { name: /discord/i })
    for (const a of discord) expect(a).toHaveAttribute('href', 'https://discord.dutchmeshcore.nl/')
  })
})

describe('theme and language menus (menu button)', () => {
  it('are ARIA menus of radio items', () => {
    renderShell()
    const theme = trigger('Theme')
    expect(theme).toHaveAttribute('aria-haspopup', 'menu')
    expect(theme).toHaveAttribute('aria-controls', 'dmc-dd-theme')
    const menu = document.getElementById('dmc-dd-theme') as HTMLElement
    expect(menu).toHaveAttribute('role', 'menu')
    expect(within(menu).getAllByRole('menuitemradio')).toHaveLength(3)
    expect(document.getElementById('dmc-dd-lang')).toHaveAttribute('role', 'menu')
  })

  it('ArrowDown on the trigger opens the menu with focus on the checked item', () => {
    act(() => setMode('dark'))
    renderShell()
    const theme = trigger('Theme')
    theme.focus()
    fireEvent.keyDown(theme, { key: 'ArrowDown' })
    expect(expanded(theme)).toBe('true')
    const dark = screen.getByRole('menuitemradio', { name: /dark/i })
    expect(dark).toHaveAttribute('aria-checked', 'true')
    expect(dark).toHaveFocus()
  })

  it('a click opens it with focus on the checked item too', () => {
    renderShell()
    fireEvent.click(trigger('Language'))
    expect(screen.getByRole('menuitemradio', { name: /english/i })).toHaveFocus()
  })

  it('arrow keys wrap, Home and End jump', () => {
    renderShell()
    fireEvent.click(trigger('Theme'))
    const [system, dark, light] = within(document.getElementById('dmc-dd-theme') as HTMLElement).getAllByRole('menuitemradio')
    expect(system).toHaveFocus()
    fireEvent.keyDown(system, { key: 'ArrowDown' })
    expect(dark).toHaveFocus()
    fireEvent.keyDown(dark, { key: 'End' })
    expect(light).toHaveFocus()
    fireEvent.keyDown(light, { key: 'ArrowDown' })
    expect(system).toHaveFocus()
    fireEvent.keyDown(system, { key: 'ArrowUp' })
    expect(light).toHaveFocus()
    fireEvent.keyDown(light, { key: 'Home' })
    expect(system).toHaveFocus()
  })

  it('choosing a mode applies it, closes the menu and returns focus to the trigger', () => {
    renderShell()
    const theme = trigger('Theme')
    fireEvent.click(theme)
    fireEvent.click(screen.getByRole('menuitemradio', { name: /light/i }))
    expect(document.documentElement.getAttribute('data-theme')).toBe('industrial-light')
    expect(document.documentElement.getAttribute('data-mode-choice')).toBe('light')
    expect(expanded(theme)).toBe('false')
    expect(theme).toHaveFocus()
    expect(screen.getByRole('menuitemradio', { name: /light/i, hidden: true })).toHaveAttribute('aria-checked', 'true')
  })

  it('choosing a language translates the shell and sets <html lang>', () => {
    renderShell()
    fireEvent.click(trigger('Language'))
    fireEvent.click(screen.getByRole('menuitemradio', { name: /nederlands/i }))
    expect(document.documentElement.getAttribute('lang')).toBe('nl')
    expect(trigger(/^handleidingen/i)).toBeInTheDocument()
    expect(trigger('Taal')).toHaveFocus()
    expect(header().getAllByRole('link', { name: /discord/i })[0]).toHaveTextContent(/vragen en meepraten/i)
  })

  it('Escape closes the menu and returns focus to the trigger', () => {
    renderShell()
    const lang = trigger('Language')
    fireEvent.click(lang)
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' })
    expect(expanded(lang)).toBe('false')
    expect(lang).toHaveFocus()
  })
})

describe('drawer', () => {
  const burger = () => header().getByRole('button', { name: 'Menu' })

  it('the burger controls the drawer and toggles it', () => {
    renderShell()
    expect(burger()).toHaveAttribute('aria-controls', 'dmc-drawer')
    expect(expanded(burger())).toBe('false')
    fireEvent.click(burger())
    expect(expanded(burger())).toBe('true')
    expect(document.body).toHaveClass('drawer-open')
    fireEvent.click(burger())
    expect(expanded(burger())).toBe('false')
    expect(document.body).not.toHaveClass('drawer-open')
  })

  it('has a group per section, open for the current one', () => {
    renderShell('/keygen')
    const groups = [...drawer().querySelectorAll('details')]
    expect(groups.map((g) => g.querySelector('summary')?.textContent)).toEqual(['Firmware', 'Guides', 'Connected tools', 'Community'])
    expect(groups.map((g) => g.open)).toEqual([false, true, false, false])
    expect(within(drawer()).getByRole('link', { name: /generate a key/i })).toHaveAttribute('aria-current', 'page')
  })

  it('closes when a link in it is followed', () => {
    renderShell()
    fireEvent.click(burger())
    fireEvent.click(within(drawer()).getByRole('link', { name: /^flash/i, hidden: true }))
    expect(document.body).not.toHaveClass('drawer-open')
    expect(expanded(burger())).toBe('false')
  })

  it('Escape inside the drawer closes it and returns focus to the burger', () => {
    renderShell()
    fireEvent.click(burger())
    const link = within(drawer()).getByRole('link', { name: 'Start' })
    link.focus()
    fireEvent.keyDown(link, { key: 'Escape' })
    expect(document.body).not.toHaveClass('drawer-open')
    expect(burger()).toHaveFocus()
  })

  it('removes the body class when the shell unmounts', () => {
    const { unmount } = renderShell()
    fireEvent.click(burger())
    unmount()
    expect(document.body).not.toHaveClass('drawer-open')
  })
})
