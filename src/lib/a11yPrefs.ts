// Typed access to the toolbox's display preferences (src/lib/a11y-prefs.js): text size, motion, contrast,
// link underlines. index.html runs the script inline in <head> before first paint (vite.config.ts,
// inline-shell-prefs); importing it here as well makes it available under vitest. Its boot is idempotent.
import { useSyncExternalStore } from 'react'
import './a11y-prefs.js'

export type A11yPrefs = DMCA11yPrefs

const api = () => globalThis.DMCA11y

export function getA11yPrefs(): A11yPrefs {
  const a = api()
  return a.state ?? a.boot(window)
}

export function setA11yPrefs(partial: Partial<A11yPrefs>): void {
  api().set(window, partial)
}

export function resetA11yPrefs(): void {
  api().set(window, { ...api().DEFAULTS })
}

export function onA11yPrefs(cb: () => void): () => void {
  window.addEventListener(api().EVENT, cb)
  return () => window.removeEventListener(api().EVENT, cb)
}

/** The current preferences and a setter; re-renders when they change. */
export function useA11yPrefs(): { prefs: A11yPrefs; set: (p: Partial<A11yPrefs>) => void; reset: () => void } {
  const prefs = useSyncExternalStore(onA11yPrefs, getA11yPrefs)
  return { prefs, set: setA11yPrefs, reset: resetA11yPrefs }
}
