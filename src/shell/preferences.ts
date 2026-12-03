// Typed access to the shared shell's preferences (vendored prefs.js): the mode (system, dark or light)
// and the language, stored in the dmc-mode and dmc-lang cookies and applied on <html>.
// index.html runs prefs.js inline in <head> before first paint (vite.config.ts, inline-shell-prefs);
// importing it here as well makes it available under vitest. Its boot is idempotent.
import './prefs.js'
import { isBaseLang, isLang, type Lang } from '../i18n'

export type Mode = 'system' | 'dark' | 'light'
export type Applied = 'industrial' | 'industrial-light'

const root = () => document.documentElement

/** The user's choice: follow the system, dark or light. */
export function getMode(): Mode {
  return globalThis.DMCPrefs.normMode(root().getAttribute('data-mode-choice')) ?? 'system'
}

/** The theme in use right now, after resolving "system". */
export function getApplied(): Applied {
  return root().getAttribute('data-theme') === 'industrial-light' ? 'industrial-light' : 'industrial'
}

export function getLang(): Lang {
  const lang = root().getAttribute('lang')
  return isLang(lang) ? lang : 'nl'
}

export function setMode(mode: Mode): void {
  globalThis.DMCPrefs.setMode(window, mode)
}

/**
 * nl, en and de go through the shell's prefs.js. A machine-translated language is toolbox-only until the shell
 * knows it: the same dmc-lang cookie, and <html lang> pinned with data-lang="fixed" so prefs.js boot leaves it
 * alone on the next visit (src/lib/mtLangBoot.js).
 */
export function setLang(lang: Lang): void {
  if (isBaseLang(lang)) {
    root().removeAttribute('data-lang')
    globalThis.DMCPrefs.setLang(window, lang)
    return
  }
  document.cookie = globalThis.DMCPrefs.cookieString('dmc-lang', lang, window.location)
  root().setAttribute('lang', lang)
  root().setAttribute('data-lang', 'fixed')
  window.dispatchEvent(new CustomEvent('dmc:prefs', { detail: { lang } }))
}

/** Subscribe to mode and language changes (the shell's dmc:prefs event). Returns the unsubscribe. */
export function onPrefs(cb: () => void): () => void {
  window.addEventListener('dmc:prefs', cb)
  return () => window.removeEventListener('dmc:prefs', cb)
}

// While the choice is "system", follow the operating system when it switches (as shell.js does).
if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if (getMode() === 'system') setMode('system')
  })
}
