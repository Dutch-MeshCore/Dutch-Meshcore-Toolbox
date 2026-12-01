// The wrapper every page sits in: the shell's .container and .page, at one content width
// (a wider one only for the channel browser and the flasher). Pages add their own class for their rules.
import type { ReactNode } from 'react'

interface PageLayoutProps {
  wide?: boolean
  className?: string
  children: ReactNode
}

export default function PageLayout({ wide = false, className = '', children }: PageLayoutProps) {
  const cls = ['container', 'page', wide ? 'page-wide' : 'page-content', className].filter(Boolean).join(' ')
  return <div className={cls}>{children}</div>
}
