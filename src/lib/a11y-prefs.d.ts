// Types for src/lib/a11y-prefs.js (classic script, exposes globalThis.DMCA11y).
export {}

declare global {
  interface DMCA11yPrefs {
    text: '100' | '115' | '130' | '150'
    font: 'default' | 'opendyslexic' | 'atkinson'
    spacing: 'default' | 'wide'
    motion: 'system' | 'reduce'
    contrast: 'system' | 'more'
    links: 'auto' | 'underline'
  }
  interface DMCA11yApi {
    KEY: string
    EVENT: string
    OPTIONS: { [K in keyof DMCA11yPrefs]: DMCA11yPrefs[K][] }
    DEFAULTS: DMCA11yPrefs
    ATTRS: Record<keyof DMCA11yPrefs, string>
    normalize(raw: unknown): DMCA11yPrefs
    read(storage: Storage | null | undefined): DMCA11yPrefs
    apply(doc: Document, prefs: DMCA11yPrefs): void
    boot(win: Window): DMCA11yPrefs
    set(win: Window, partial: Partial<DMCA11yPrefs>): DMCA11yPrefs
    state: DMCA11yPrefs | null
  }
  var DMCA11y: DMCA11yApi
}
