import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { STRINGS, type Lang, type StringKey } from '../i18n'
import { getLang, onPrefs, setLang as setPrefLang } from '../shell/preferences'

interface LangContextValue {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: StringKey) => string
}

export const LangContext = createContext<LangContextValue>({
  lang: 'en',
  setLang: () => {},
  t: (key) => STRINGS.en[key],
})

/**
 * The language comes from the shared shell's preferences (src/shell/prefs.js): the dmc-lang cookie,
 * else the old meshcore-lang key, else the browser language, else nl. prefs.js keeps <html lang> in step.
 */
export function LangProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(onPrefs, getLang)

  const t = useCallback((key: StringKey): string => {
    return STRINGS[lang][key] ?? STRINGS.en[key] ?? key
  }, [lang])

  const value = useMemo(() => ({ lang, setLang: setPrefLang, t }), [lang, t])

  return (
    <LangContext.Provider value={value}>
      {children}
    </LangContext.Provider>
  )
}

export function useLang() {
  return useContext(LangContext)
}
