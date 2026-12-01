// The one head of every page: eyebrow (the menu section), h1 (the menu label), a one-line lead.
// The words come from the menu data (src/shell/nav.toolbox.json), so the h1, the menu entry, the
// document title and the home page card cannot drift apart. The home page has no menu entry: its
// h1 is the site name and its eyebrow the community line of the menu.
import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { useLang } from '../../hooks/useLang'
import { NAV, routeInfo, say } from '../../shell/nav'
import type { Lang } from '../../i18n'
import { SITE_NAME } from '../../shell/strings'

/** The menu entry of a route and the section (primary menu item) it sits under. */
export function menuEntry(pathname: string, lang: Lang) {
  const { item } = routeInfo(pathname)
  if (!item) return { title: SITE_NAME, eyebrow: say(NAV.disclaimer.label, lang), sub: '' }
  const section = NAV.primary.find((p) => p.id === item.id || (p.children ?? []).some((c) => c.id === item.id))
  return {
    title: say(item.label, lang),
    eyebrow: section ? say(section.label, lang) : '',
    sub: 'sub' in item && item.sub ? say(item.sub, lang) : '',
  }
}

interface PageHeadProps {
  /** One line under the h1: what the page is for. */
  lead: ReactNode
  /** Buttons next to the lead (for example "Serial console" on the flasher). */
  actions?: ReactNode
}

export default function PageHead({ lead, actions }: PageHeadProps) {
  const { pathname } = useLocation()
  const { lang } = useLang()
  const { title, eyebrow } = menuEntry(pathname, lang)
  return (
    <div className="page-head">
      {eyebrow && <div className="eyebrow">{eyebrow}</div>}
      <h1>{title}</h1>
      <p className="lead">{lead}</p>
      {actions && <div className="row page-head-actions">{actions}</div>}
    </div>
  )
}
