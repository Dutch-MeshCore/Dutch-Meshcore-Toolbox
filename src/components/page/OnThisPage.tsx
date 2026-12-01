// "On this page": links to the sections of a long page. Shown from four sections up; a long list
// (the changelog) starts closed so it does not push the page down.
import { Link, useLocation } from 'react-router-dom'
import { useLang } from '../../hooks/useLang'
import type { PageSection } from '../../lib/siteSearch'
export type { PageSection }

export const TOC_MIN_SECTIONS = 4
export const TOC_OPEN_MAX = 10

export default function OnThisPage({ sections }: { sections: PageSection[] }) {
  const { pathname, search } = useLocation()
  const { t } = useLang()
  if (sections.length < TOC_MIN_SECTIONS) return null
  const list = (
    <ul>
      {sections.map((s) => (
        <li key={s.id}>
          <Link
            to={{ pathname, search, hash: `#${s.id}` }}
            onClick={() => document.getElementById(s.id)?.scrollIntoView?.()}
          >
            {s.title}
          </Link>
        </li>
      ))}
    </ul>
  )
  if (sections.length > TOC_OPEN_MAX) {
    return (
      <details className="on-this-page">
        <summary className="eyebrow">{t('on_this_page')} ({sections.length})</summary>
        <nav aria-label={t('on_this_page')}>{list}</nav>
      </details>
    )
  }
  return (
    <nav className="on-this-page" aria-label={t('on_this_page')}>
      <div className="eyebrow">{t('on_this_page')}</div>
      {list}
    </nav>
  )
}
