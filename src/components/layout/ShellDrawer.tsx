// The drawer of the shared DMC shell: the menu below 1024px, one group per section, the current one open.
// Markup follows src/shell/navmodel.js (drawerHTML). shell.css shows it while <body> has the class
// "drawer-open" (ShellLayout sets it) and places it under the navbar with --drawer-top.
import { forwardRef } from 'react'
import { useLang } from '../../hooks/useLang'
import { NAV, say, type NavItem } from '../../shell/nav'
import { NavAnchor, currentState } from './shellParts'

interface ShellDrawerProps {
  page: string
  section: string
  /** Called when a link in the drawer is followed: the layout closes the drawer. */
  onNavigate: () => void
}

const ShellDrawer = forwardRef<HTMLDivElement, ShellDrawerProps>(function ShellDrawer({ page, section, onNavigate }, ref) {
  const { lang } = useLang()
  return (
    <div className="drawer" id="dmc-drawer" ref={ref}>
      {NAV.primary.map((item) => {
        if (!item.children) {
          return (
            <NavAnchor key={item.id} item={item as NavItem} className="drawer-link drawer-top" current={currentState(item, page, item.id === section)} onClick={onNavigate}>
              {say(item.label, lang)}
            </NavAnchor>
          )
        }
        return (
          <details key={item.id} className="drawer-group" open={item.id === section}>
            <summary className="drawer-link drawer-top">{say(item.label, lang)}</summary>
            {/* A section whose main page has no item of its own lists that page first (navmodel.js, 2026-10-21). */}
            {item.page && item.href && !item.children.some((c) => c.href === item.href) && (
              <NavAnchor item={item as NavItem} className="drawer-link" current={currentState(item, page)} onClick={onNavigate}>
                {say(item.label, lang)}
              </NavAnchor>
            )}
            {item.children.map((c) => (
              <NavAnchor key={c.id} item={c} className="drawer-link" current={currentState(c, page)} onClick={onNavigate}>
                {say(c.label, lang)}
              </NavAnchor>
            ))}
          </details>
        )
      })}
    </div>
  )
})

export default ShellDrawer
