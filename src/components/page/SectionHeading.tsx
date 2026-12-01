// A section heading with an explicit, language-independent id and a small "#" link to it.
// "#/route#id" scrolls here on load (ShellLayout) and on click (below, for a repeat click on the
// same link, which does not change the URL).
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useLang } from '../../hooks/useLang'

interface SectionHeadingProps {
  id: string
  level?: 2 | 3
  /** Extra classes, for example "panel-legend" where the heading sits at the top of a panel. */
  className?: string
  children: ReactNode
}

export default function SectionHeading({ id, level = 2, className = '', children }: SectionHeadingProps) {
  const { pathname, search } = useLocation()
  const { t } = useLang()
  const Tag = level === 3 ? 'h3' : 'h2'
  return (
    <Tag id={id} className={`section-heading${className ? ` ${className}` : ''}`}>
      {children}
      <Link
        className="section-anchor"
        to={{ pathname, search, hash: `#${id}` }}
        aria-label={t('section_link')}
        onClick={() => document.getElementById(id)?.scrollIntoView?.()}
      >
        #
      </Link>
    </Tag>
  )
}
