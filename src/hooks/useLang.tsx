import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { STRINGS, isBaseLang, type Lang, type StringKey } from '../i18n'
import { bundleFor, loadLocale, localesVersion, onLocales } from '../locales'
import { getLang, onPrefs, setLang as setPrefLang } from '../shell/preferences'

interface LangContextValue {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: StringKey) => string
  /** Changes when a machine-translated bundle has loaded, so memoised copy can depend on it. */
  localesVersion: number
}

export const LangContext = createContext<LangContextValue>({
  lang: 'en',
  setLang: () => {},
  t: (key) => STRINGS.en[key],
  localesVersion: 0,
})

/** A UI string: the hand-written language, else the loaded bundle, else English, else the key. */
export function translate(key: StringKey, lang: Lang): string {
  if (isBaseLang(lang)) return STRINGS[lang][key] ?? STRINGS.en[key] ?? key
  return bundleFor(lang)?.strings?.[key] ?? STRINGS.en[key] ?? key
}

/**
 * The language comes from the shared shell's preferences (src/shell/prefs.js): the dmc-lang cookie,
 * else the old meshcore-lang key, else the browser language, else nl. prefs.js keeps <html lang> in step.
 * A machine-translated language loads its bundle (src/locales/) on first use; until then text is English.
 */
export function LangProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(onPrefs, getLang)
  const version = useSyncExternalStore(onLocales, localesVersion)

  useEffect(() => { void loadLocale(lang) }, [lang])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const t = useCallback((key: StringKey): string => translate(key, lang), [lang, version])

  const value = useMemo(() => ({ lang, setLang: setPrefLang, t, localesVersion: version }), [lang, t, version])

  return (
    <LangContext.Provider value={value}>
      {children}
    </LangContext.Provider>
  )
}

export function useLang() {
  return useContext(LangContext)
}
