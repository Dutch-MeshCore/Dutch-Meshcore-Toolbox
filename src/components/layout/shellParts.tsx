// Small pieces shared by the header, drawer and footer of the shared DMC shell.
// The markup (class names, ARIA, element order) follows src/shell/navmodel.js; shellParity.test.tsx compares them.
import type { MouseEventHandler, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ICONS, NAV, routeOf, type NavItem } from '../../shell/nav'

/** "page" on the link to the page being shown, "true" on an ancestor of it (navmodel.js currentState). */
export function currentState(item: { page?: string; hash?: string }, page: string, ancestor = false): 'page' | 'true' | undefined {
  if (item.page && item.page === page && !item.hash) return 'page'
  return ancestor ? 'true' : undefined
}

interface NavAnchorProps {
  item: Pick<NavItem, 'href' | 'external'>
  className?: string
  current?: 'page' | 'true'
  ariaLabel?: string
  /** navmodel.js leaves the "ext" class off some links to another site (the card button). */
  noExtClass?: boolean
  onClick?: MouseEventHandler<HTMLAnchorElement>
  children: ReactNode
}

/** A menu link: a router link for a toolbox route, a new-tab link for another site. */
export function NavAnchor({ item, className, current, ariaLabel, noExtClass, onClick, children }: NavAnchorProps) {
  const cls = [className, item.external && !noExtClass ? 'ext' : ''].filter(Boolean).join(' ') || undefined
  const route = routeOf(item)
  if (route) {
    return <Link className={cls} to={route} aria-current={current} aria-label={ariaLabel} onClick={onClick}>{children}</Link>
  }
  const ext = item.external ? { target: '_blank', rel: 'noopener' } : {}
  return <a className={cls} href={item.href} {...ext} aria-current={current} aria-label={ariaLabel} onClick={onClick}>{children}</a>
}

/** The wordmark: an optional faint prefix, the text, an optional accented suffix (#dmc). */
export function BrandMark() {
  const m = NAV.brand.mark ?? { prefix: '#', text: 'dmc' }
  return (
    <span className="brand-mark" aria-hidden="true">
      {m.prefix && <span className="bk">{m.prefix}</span>}
      {m.text}
      {m.suffix && <span className="tld">{m.suffix}</span>}
    </span>
  )
}

const SVG_STROKE = {
  viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
  strokeLinecap: 'round', strokeLinejoin: 'round',
} as const

/** A stroke icon from the shell set, by its path data. */
export function StrokeIcon({ paths, className }: { paths: string; className?: string }) {
  return <svg className={className} {...SVG_STROKE} aria-hidden={className ? true : undefined} dangerouslySetInnerHTML={{ __html: paths }} />
}

export function MegaIcon({ name }: { name?: string }) {
  return (
    <span className="mega-ico" aria-hidden="true">
      <StrokeIcon paths={(name && ICONS[name]) || ''} />
    </span>
  )
}
