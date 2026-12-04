// The accessibility dialog: the display settings (A11ySettings) behind the header button between theme and
// language. Mounted once in ShellLayout and opened through a11yBus. A modal: focus stays inside while it is
// open (Tab wraps), Escape, the close button and a click on the backdrop close it, and focus goes back to
// whatever opened it. Following the "More about accessibility" link or any route change closes it too.
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { useLang } from '../../hooks/useLang'
import { pickCopy } from '../../locales'
import { findItem, say } from '../../shell/nav'
import A11ySettings from './A11ySettings'
import { a11yCopy } from './a11yCopy'
import { A11Y_DIALOG_EVENT } from './a11yBus'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function A11yDialog() {
  const { lang, t } = useLang()
  const c = pickCopy(a11yCopy, lang)
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    const show = () => {
      returnFocus.current = document.activeElement as HTMLElement | null
      setOpen(true)
    }
    window.addEventListener(A11Y_DIALOG_EVENT, show)
    return () => window.removeEventListener(A11Y_DIALOG_EVENT, show)
  }, [])

  const close = useCallback((restore = true) => {
    setOpen(false)
    const back = returnFocus.current
    returnFocus.current = null
    if (restore && back && document.contains(back)) back.focus()
  }, [])

  useEffect(() => { if (open) closeRef.current?.focus() }, [open])

  // Escape closes, from anywhere on the page.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, close])

  // A route change (back, forward) closes it and leaves focus to the new page.
  useEffect(() => {
    setOpen(false)
    returnFocus.current = null
  }, [location.pathname, location.search])

  // Tab and Shift+Tab wrap inside the dialog.
  function onKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'Tab' || !panelRef.current) return
    const items = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }

  if (!open) return null

  return createPortal(
    <div className="help-overlay open a11y-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close() }}>
      <div
        className="help-dialog a11y-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}
        ref={panelRef} onKeyDown={onKeyDown}
      >
        <div className="help-dialog-head">
          <h2 id={titleId}>{say(findItem('site-a11y').label, lang)}</h2>
          <button ref={closeRef} type="button" className="help-close-btn" onClick={() => close()} aria-label={t('close')}>×</button>
        </div>
        <div className="help-body">
          <p className="a11y-dialog-intro">{c.intro}</p>
          <A11ySettings c={c} />
          <p className="a11y-dialog-more"><Link to="/accessibility" onClick={() => close(false)}>{c.more} →</Link></p>
        </div>
      </div>
    </div>,
    document.body,
  )
}
