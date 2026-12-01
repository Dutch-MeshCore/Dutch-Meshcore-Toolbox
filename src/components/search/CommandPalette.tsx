// The command palette: Ctrl+K or "/" (not while typing in a field), or the search field on the home
// and 404 pages. Searches pages, their sections and the CLI commands; arrow keys, Enter and Escape.
// It is mounted once in ShellLayout, outside the header, the drawer and the footer.
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLang } from '../../hooks/useLang'
import { buildSearchIndex, search, type SearchResult } from '../../lib/siteSearch'
import { sectionsOf } from './pageSections'
import { SEARCH_EVENT } from './searchBus'

/** True while the key press would type into something. */
export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el || !el.tagName) return false
  if (el.isContentEditable) return true
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}

export default function CommandPalette() {
  const { t, lang } = useLang()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const listId = useId()

  const index = useMemo(() => (open ? buildSearchIndex(lang, sectionsOf) : []), [open, lang])
  const results = useMemo(() => search(index, query), [index, query])

  // Open from the search field and from the keyboard.
  useEffect(() => {
    const show = () => {
      returnFocus.current = document.activeElement as HTMLElement | null
      setQuery('')
      setActive(0)
      setOpen(true)
    }
    const onKey = (e: KeyboardEvent) => {
      if (open || e.defaultPrevented) return
      const ctrlK = (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k'
      const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target)
      if (!ctrlK && !slash) return
      e.preventDefault()
      show()
    }
    window.addEventListener(SEARCH_EVENT, show)
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener(SEARCH_EVENT, show)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => { if (open) inputRef.current?.focus() }, [open])
  useEffect(() => { setActive(0) }, [query])

  function close() {
    setOpen(false)
    const back = returnFocus.current
    returnFocus.current = null
    if (back && document.contains(back)) back.focus()
  }

  function choose(r: SearchResult | undefined) {
    if (!r) return
    setOpen(false)
    returnFocus.current = null
    if (r.to) navigate(r.to)
    else if (r.href) window.open(r.href, '_blank', 'noopener')
  }

  function onKeyDown(e: ReactKeyboardEvent) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (results.length ? (a + 1) % results.length : 0)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (results.length ? (a - 1 + results.length) % results.length : 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); choose(results[active]) }
    else if (e.key === 'Tab') { e.preventDefault() } // one focus stop: the field; results are reached with the arrow keys
  }

  useEffect(() => {
    if (!open) return
    document.getElementById(`${listId}-${active}`)?.scrollIntoView?.({ block: 'nearest' })
  }, [open, active, listId])

  if (!open) return null

  const groupTitle = { page: t('search_group_pages'), section: t('search_group_sections'), command: t('search_group_commands') }
  const done = () => { setOpen(false); returnFocus.current = null }

  return (
    <div className="modal-backdrop palette-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close() }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label={t('search_label')} onKeyDown={onKeyDown}>
        <input
          ref={inputRef}
          className="palette-input"
          type="text"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-activedescendant={results.length ? `${listId}-${active}` : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          placeholder={t('palette_placeholder')}
          aria-label={t('search_label')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <ul id={listId} className="palette-list" role="listbox" aria-label={t('search_label')}>
          {results.map((r, i) => {
            const showGroup = i === 0 || results[i - 1].kind !== r.kind
            const cls = `palette-item${i === active ? ' active' : ''}${r.kind === 'command' ? ' command' : ''}`
            const body = (
              <>
                <span className="palette-title">{r.title}</span>
                {r.sub && <span className="palette-sub">{r.sub}</span>}
              </>
            )
            return (
              <li key={r.id} role="presentation">
                {showGroup && <div className="palette-group" role="presentation">{groupTitle[r.kind]}</div>}
                {r.to ? (
                  <Link id={`${listId}-${i}`} role="option" aria-selected={i === active} tabIndex={-1} className={cls} to={r.to} onClick={done} onMouseMove={() => setActive(i)}>
                    {body}
                  </Link>
                ) : (
                  <a id={`${listId}-${i}`} role="option" aria-selected={i === active} tabIndex={-1} className={cls} href={r.href} target="_blank" rel="noopener" onClick={done} onMouseMove={() => setActive(i)}>
                    {body}
                  </a>
                )}
              </li>
            )
          })}
        </ul>
        {query.trim() && results.length === 0 && <p className="palette-empty" role="status">{t('search_none')}</p>}
        <p className="palette-hint">{t('search_hint')}</p>
      </div>
    </div>
  )
}
