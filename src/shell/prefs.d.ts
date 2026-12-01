// Types for the vendored prefs.js (classic script, exposes globalThis.DMCPrefs).
export {}

declare global {
  interface DMCPrefsApi {
    MODES: string[]
    LANGS: string[]
    readCookie(cookieString: string, name: string): string | null
    normMode(v: unknown): 'system' | 'dark' | 'light' | null
    normLang(v: unknown): 'nl' | 'en' | 'de' | null
    resolveMode(input: { cookie?: string | null; themeCookie?: string | null; legacy?: string[] }): 'system' | 'dark' | 'light'
    resolveLang(input: { cookie?: string | null; legacy?: string[]; navigatorLanguages?: readonly string[] }): 'nl' | 'en' | 'de'
    appliedTheme(mode: string, prefersLight: boolean): 'industrial' | 'industrial-light'
    cookieString(name: string, value: string, loc?: { hostname?: string; protocol?: string }): string
    boot(win: Window): { mode: string; lang: string }
    setMode(win: Window, mode: string): 'industrial' | 'industrial-light'
    setLang(win: Window, lang: string): 'nl' | 'en' | 'de'
    state?: { mode: string; lang: string }
  }
  var DMCPrefs: DMCPrefsApi
}
