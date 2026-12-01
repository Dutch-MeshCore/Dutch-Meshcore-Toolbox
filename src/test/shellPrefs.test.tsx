import { describe, it, expect, beforeEach, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { LangProvider, useLang } from '../hooks/useLang'
import { STRINGS } from '../i18n'
import { useTheme } from '../hooks/useTheme'
import { getMode, setLang, setMode } from '../shell/preferences'

function Probe() {
  const { lang, setLang: set, t } = useLang()
  const { theme, applied, setTheme } = useTheme()
  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span data-testid="word">{t(KEY)}</span>
      <span data-testid="theme">{theme}</span>
      <span data-testid="applied">{applied}</span>
      <button onClick={() => set('de')}>de</button>
      <button onClick={() => setTheme('light')}>light</button>
    </div>
  )
}

const html = document.documentElement
// Any key whose text differs per language: the expected text is read from the strings themselves.
const KEY = 'faq_title' as const

describe('shell preferences', () => {
  beforeEach(() => {
    act(() => { setLang('en'); setMode('system') })
  })

  it('boots with a mode, a theme and a language on <html>', () => {
    expect(html.getAttribute('data-mode-choice')).toBe('system')
    expect(html.getAttribute('data-theme')).toBe('industrial')
    expect(html.getAttribute('lang')).toBe('en')
  })

  it('setLang updates <html lang>, the cookie and the translations', () => {
    render(<LangProvider><Probe /></LangProvider>)
    expect(STRINGS.en[KEY]).not.toBe(STRINGS.de[KEY])
    expect(screen.getByTestId('word')).toHaveTextContent(STRINGS.en[KEY])
    act(() => screen.getByRole('button', { name: 'de' }).click())
    expect(screen.getByTestId('lang')).toHaveTextContent('de')
    expect(screen.getByTestId('word')).toHaveTextContent(STRINGS.de[KEY])
    expect(html.getAttribute('lang')).toBe('de')
    expect(document.cookie).toContain('dmc-lang=de')
  })

  it('setTheme applies the industrial light theme and stores the choice', () => {
    render(<LangProvider><Probe /></LangProvider>)
    act(() => screen.getByRole('button', { name: 'light' }).click())
    expect(screen.getByTestId('theme')).toHaveTextContent('light')
    expect(screen.getByTestId('applied')).toHaveTextContent('industrial-light')
    expect(html.getAttribute('data-theme')).toBe('industrial-light')
    expect(html.getAttribute('data-mode-choice')).toBe('light')
    expect(document.cookie).toContain('dmc-mode=light')
  })

  it('a change made elsewhere (the dmc:prefs event) reaches the hooks', () => {
    render(<LangProvider><Probe /></LangProvider>)
    act(() => { globalThis.DMCPrefs.setLang(window, 'nl') })
    expect(screen.getByTestId('lang')).toHaveTextContent('nl')
    expect(screen.getByTestId('word')).toHaveTextContent(STRINGS.nl[KEY])
  })

  it('maps the removed toolbox themes onto a mode', () => {
    const P = globalThis.DMCPrefs
    // win95 was a style, not a mode: it falls back to following the system.
    expect(P.resolveMode({ cookie: null, legacy: ['win95'] })).toBe('system')
    expect(P.resolveMode({ cookie: null, legacy: ['minimalistic'] })).toBe('light')
    expect(P.resolveMode({ cookie: null, legacy: ['light'] })).toBe('light')
    expect(P.resolveMode({ cookie: null, legacy: ['dark'] })).toBe('dark')
    expect(P.resolveLang({ cookie: null, legacy: ['de'], navigatorLanguages: ['en-US'] })).toBe('de')
  })
})

describe('following the operating system', () => {
  it('re-applies the theme when the system scheme flips while the choice is "system"', async () => {
    let light = false
    const listeners: Array<() => void> = []
    vi.stubGlobal('matchMedia', (query: string) => ({
      get matches() { return light },
      media: query,
      addEventListener: (_: string, cb: () => void) => { listeners.push(cb) },
      removeEventListener: () => {},
    }))
    vi.resetModules()
    const prefs = await import('../shell/preferences')
    prefs.setMode('system')
    expect(html.getAttribute('data-theme')).toBe('industrial')

    light = true
    listeners.forEach((cb) => cb())
    expect(html.getAttribute('data-theme')).toBe('industrial-light')
    expect(getMode()).toBe('system')

    // An explicit choice does not follow the system.
    prefs.setMode('dark')
    light = false
    listeners.forEach((cb) => cb())
    expect(html.getAttribute('data-theme')).toBe('industrial')
    light = true
    listeners.forEach((cb) => cb())
    expect(html.getAttribute('data-theme')).toBe('industrial')
    vi.unstubAllGlobals()
  })
})
