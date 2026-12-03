// A quiet "checked on <date>" line under facts that come from src/data/. When several facts are
// shown together, the line gives the oldest check date: every fact above it was checked that day or later.
import { useLang } from '../../hooks/useLang'
import type { Lang } from '../../i18n'

const LOCALES: Record<Lang, string> = {
  nl: 'nl-NL', en: 'en-GB', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it-IT', pl: 'pl-PL', pt: 'pt-PT', cs: 'cs-CZ',
  sv: 'sv-SE', da: 'da-DK', nb: 'nb-NO', fi: 'fi-FI', hu: 'hu-HU', ro: 'ro-RO', el: 'el-GR',
}

export function formatDate(iso: string, lang: Lang): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat(LOCALES[lang], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d)
}

export function oldest(items: readonly { lastChecked: string }[]): string {
  return items.map((i) => i.lastChecked).sort()[0] ?? ''
}

export default function Freshness({ facts }: { facts: readonly { lastChecked: string }[] }) {
  const { t, lang } = useLang()
  const date = oldest(facts)
  if (!date) return null
  return <p className="freshness">{t('checked_on').replace('{date}', formatDate(date, lang))}</p>
}
