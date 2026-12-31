// The one layout route: skip link, shared header, drawer, <main id="main"> with the page, shared footer.
// It also owns the document title, scrolling on navigation and the drawer state.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { useLang } from '../../hooks/useLang'
import { routeInfo, say } from '../../shell/nav'
import { SHELL_STRINGS, pageTitle } from '../../shell/strings'
import ShellDrawer from './ShellDrawer'
import ShellFooter from './ShellFooter'
import ShellHeader from './ShellHeader'
import MtNotice from './MtNotice'
import CommandPalette from '../search/CommandPalette'
import A11yDialog from '../a11y/A11yDialog'

export default function ShellLayout() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const { lang } = useLang()
  const { page, section, item } = routeInfo(location.pathname, location.search)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const drawerRef = useRef<HTMLDivElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const isHome = location.pathname === '/'

  // "Page name | DutchMeshCore Toolbox": the menu label of the route, the site name alone on the home
  // page, the 404 heading for a route that is in no menu.
  useEffect(() => {
    const name = item ? say(item.label, lang) : isHome ? null : say(SHELL_STRINGS.notFoundTitle, lang)
    document.title = pageTitle(name)
  }, [item, isHome, lang])

  // A new page starts at the top, unless the URL names a section (#/filter-guide#presets) or the
  // visitor went back or forward (the browser restores the position itself). A switch that only replaces the
  // query of this page (useQueryParam) is not a new page: the visitor stays where they are.
  const lastPath = useRef<string | null>(null)
  useEffect(() => {
    const samePage = navigationType === 'REPLACE' && lastPath.current === location.pathname
    lastPath.current = location.pathname
    if (location.hash) {
      let target: HTMLElement | null = null
      try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))) } catch { /* malformed escape: no target */ }
      if (target) { target.scrollIntoView(); return }
    }
    if (navigationType !== 'POP' && !samePage && !location.hash) window.scrollTo(0, 0)
  }, [location.pathname, location.hash, navigationType])

  // The drawer: shell.css shows it while <body> has "drawer-open", fixed under the sticky navbar.
  useEffect(() => {
    document.body.classList.toggle('drawer-open', drawerOpen)
    if (!drawerOpen) return
    const place = () => {
      const bar = document.querySelector('.navbar')
      if (bar && drawerRef.current) {
        drawerRef.current.style.setProperty('--drawer-top', `${Math.max(0, bar.getBoundingClientRect().bottom)}px`)
      }
    }
    // Escape closes the drawer; focus goes back to the burger when it was inside the drawer.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const inDrawer = drawerRef.current?.contains(document.activeElement)
      setDrawerOpen(false)
      if (inDrawer) document.querySelector<HTMLElement>('.burger')?.focus()
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, { passive: true })
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [drawerOpen])
  useEffect(() => () => document.body.classList.remove('drawer-open'), [])

  // A route change closes the drawer (a drawer link also closes it on click).
  useEffect(() => { setDrawerOpen(false) }, [location.pathname, location.search])

  const closeDrawer = useCallback(() => setDrawerOpen(false), [])
  const toggleDrawer = useCallback(() => setDrawerOpen((open) => !open), [])

  // With hash routing a plain "#main" link would be read as the route "/main": move focus by hand.
  function skipToMain(e: MouseEvent<HTMLAnchorElement>) {
    e.preventDefault()
    mainRef.current?.focus()
    mainRef.current?.scrollIntoView?.()
  }

  return (
    <>
      <a className="skip-link" href="#main" onClick={skipToMain}>{say(SHELL_STRINGS.skip, lang)}</a>
      <ShellHeader page={page} section={section} drawerOpen={drawerOpen} onToggleDrawer={toggleDrawer} />
      <ShellDrawer ref={drawerRef} page={page} section={section} onNavigate={closeDrawer} />
      <main id="main" tabIndex={-1} ref={mainRef}>
        <MtNotice />
        <Outlet />
      </main>
      <ShellFooter />
      <CommandPalette />
      <A11yDialog />
    </>
  )
}
