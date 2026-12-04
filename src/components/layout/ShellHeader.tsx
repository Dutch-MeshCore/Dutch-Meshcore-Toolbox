// The shared DMC header: brand mark with the current section, mega menus, theme menu, accessibility button
// (toolbox-only, opens src/components/a11y/A11yDialog), language menu, burger.
// Markup follows src/shell/navmodel.js (headerHTML) so the vendored shell.css applies unmodified; the
// behaviour is a port of src/shell/shell.js (wire): nav sections are disclosures (a button that shows a
// panel of links), theme and language are ARIA menus with arrow-key focus. Every dropdown closes on
// Escape (focus back on its trigger), on a click outside, when focus leaves it and on a route change.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { FocusEvent, KeyboardEvent, ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { useLang } from '../../hooks/useLang'
import { useTheme } from '../../hooks/useTheme'
import type { Lang } from '../../i18n'
import {
  LANGS, MODES, MODE_ICONS, MT_LANG_MENU, NAV, UI, findItem, say,
  type NavCard, type NavChild, type NavItem, type NavPrimary,
} from '../../shell/nav'
import { BrandMark, MegaIcon, NavAnchor, StrokeIcon, currentState } from './shellParts'
import { A11Y_ICON, openA11yDialog } from '../a11y/a11yBus'

interface ShellHeaderProps {
  /** Page id of the current route ('' for home and 404). */
  page: string
  /** Id of the primary item the page sits under ('' for none). */
  section: string
  drawerOpen: boolean
  onToggleDrawer: () => void
}

const MENU_IDS = ['dmc-dd-theme', 'dmc-dd-lang']

export default function ShellHeader({ page, section, drawerOpen, onToggleDrawer }: ShellHeaderProps) {
  const { lang, setLang, t } = useLang()
  const { theme, setTheme } = useTheme()
  const location = useLocation()
  const [openId, setOpenId] = useState<string | null>(null)
  const headerRef = useRef<HTMLElement>(null)

  const trigger = useCallback((id: string) =>
    headerRef.current?.querySelector<HTMLElement>(`[aria-controls="${id}"]`) ?? null, [])
  const menuItems = useCallback((id: string) =>
    [...(headerRef.current?.querySelectorAll<HTMLElement>(`#${id} [role^="menuitem"]`) ?? [])], [])

  // A menu (theme, language) opens with focus on the checked item, or the first one.
  useEffect(() => {
    if (!openId || !MENU_IDS.includes(openId)) return
    const items = menuItems(openId)
    const target = items.find((i) => i.getAttribute('aria-checked') === 'true') ?? items[0]
    target?.focus()
  }, [openId, menuItems])

  // Route change: close everything.
  useEffect(() => { setOpenId(null) }, [location.pathname, location.search, location.hash])

  // Click outside a dropdown closes it; Escape closes it and puts focus back on its trigger.
  useEffect(() => {
    if (!openId) return
    function onClick(e: MouseEvent) {
      const target = e.target as Element | null
      if (target?.closest?.('.dd-trig') || target?.closest?.('.dd-menu')) return
      setOpenId(null)
    }
    function onKeyDown(e: globalThis.KeyboardEvent) {
      if (e.key !== 'Escape' || !openId) return
      const trig = trigger(openId)
      if (trig?.parentElement?.contains(document.activeElement)) trig.focus()
      setOpenId(null)
    }
    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('click', onClick)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [openId, trigger])

  const toggle = (id: string) => setOpenId((cur) => (cur === id ? null : id))

  // Focus moved to something outside the open dropdown: close it. A null relatedTarget (a click on the
  // page background) is left to the click handler. So is a press on another menu's button: focus moves
  // there on pointerdown and the click opens that menu on pointerup; closing in between would flash
  // the page through.
  const pressing = useRef(false)
  useEffect(() => {
    const down = () => { pressing.current = true }
    const up = () => { pressing.current = false }
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('pointerup', up, true)
    document.addEventListener('pointercancel', up, true)
    return () => {
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('pointerup', up, true)
      document.removeEventListener('pointercancel', up, true)
    }
  }, [])

  function onBlur(id: string) {
    return (e: FocusEvent<HTMLElement>) => {
      const to = e.relatedTarget as Element | null
      if (openId !== id || !to || e.currentTarget.contains(to)) return
      if (pressing.current && to.closest('.dd-trig')) return
      setOpenId(null)
    }
  }

  // Menu button pattern: arrows on the trigger open the menu, arrows, Home and End move inside it.
  function onMenuKeyDown(id: string) {
    return (e: KeyboardEvent<HTMLElement>) => {
      if (e.target === trigger(id) && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault()
        setOpenId(id)
        return
      }
      const items = menuItems(id)
      const i = items.indexOf(e.target as HTMLElement)
      if (i < 0) return
      const next = ({
        ArrowDown: (i + 1) % items.length,
        ArrowUp: (i - 1 + items.length) % items.length,
        Home: 0,
        End: items.length - 1,
      } as Record<string, number>)[e.key]
      if (next === undefined) return
      e.preventDefault()
      items[next].focus()
    }
  }

  // After a menu choice: close and put focus back on the trigger (the item is hidden now).
  function chosen(id: string) {
    setOpenId(null)
    trigger(id)?.focus()
  }

  const ddClass = (id: string, extra = '') => `dd${extra}${openId === id ? ' open' : ''}`
  const sub = NAV.primary.find((p) => p.id === section)?.label

  return (
    <header className="navbar" ref={headerRef}>
      <div className="navbar-inner">
        <NavAnchor item={NAV.brand} className="brand" ariaLabel={NAV.brand.name}>
          <BrandMark />
          {sub && (
            <span className="brand-sub"><span className="brand-sep" aria-hidden="true">/</span>{say(sub, lang)}</span>
          )}
        </NavAnchor>

        <nav className="primary-nav" aria-label={NAV.brand.name}>
          <ul className="primary">
            {NAV.primary.map((item) => {
              if (!item.children) {
                return (
                  <li key={item.id}>
                    <NavAnchor item={item as NavItem} className="nav-link" current={currentState(item, page, item.id === section)}>
                      {say(item.label, lang)}
                    </NavAnchor>
                  </li>
                )
              }
              const id = `dmc-dd-${item.id}`
              const active = item.id === section
              const mega = !!item.groups
              return (
                <li key={item.id} className={ddClass(id, `${mega ? ' mega-dd' : ' left'}${active ? ' is-active' : ''}`)} onBlur={onBlur(id)}>
                  <button
                    className="nav-link dd-trig" type="button" aria-expanded={openId === id} aria-controls={id}
                    aria-current={mega && active ? 'true' : undefined} onClick={() => toggle(id)}
                  >
                    {say(item.label, lang)}<span className="caret" aria-hidden="true">{'▾'}</span>
                  </button>
                  <div className={`dd-menu${mega ? ' mega' : ''}`} id={id}>
                    {mega
                      ? <MegaPanel item={item} page={page} lang={lang} />
                      : item.children.map((c) => (
                          <NavAnchor key={c.id} item={c} current={currentState(c, page)}>{say(c.label, lang)}</NavAnchor>
                        ))}
                  </div>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="controls">
          <div className={ddClass('dmc-dd-theme')} onBlur={onBlur('dmc-dd-theme')} onKeyDown={onMenuKeyDown('dmc-dd-theme')}>
            <button
              className="dd-trig chip-trig icon-trig" type="button" id="dmc-dd-theme-trig" aria-haspopup="menu"
              aria-expanded={openId === 'dmc-dd-theme'} aria-controls="dmc-dd-theme" onClick={() => toggle('dmc-dd-theme')}
            >
              <StrokeIcon className="theme-ico theme-dark" paths={MODE_ICONS.dark} />
              <StrokeIcon className="theme-ico theme-light" paths={MODE_ICONS.light} />
              <span className="vh">{say(UI.theme, lang)}</span>
            </button>
            <div className="dd-menu" id="dmc-dd-theme" role="menu" aria-labelledby="dmc-dd-theme-trig">
              {MODES.map(([id, label]) => (
                <Radio key={id} attr="data-set-mode" value={id} checked={theme === id} onChoose={() => { setTheme(id); chosen('dmc-dd-theme') }}>
                  <StrokeIcon className="mode-ico" paths={MODE_ICONS[id]} />{say(label, lang)}
                </Radio>
              ))}
            </div>
          </div>

          {/* Toolbox-only (data-toolbox, so the parity test skips it): opens the accessibility dialog. */}
          <button className="chip-trig icon-trig a11y-trig" type="button" aria-haspopup="dialog" data-toolbox="" onClick={openA11yDialog}>
            <StrokeIcon className="a11y-ico" paths={A11Y_ICON} />
            <span className="vh">{say(findItem('site-a11y').label, lang)}</span>
          </button>

          <div className={ddClass('dmc-dd-lang')} onBlur={onBlur('dmc-dd-lang')} onKeyDown={onMenuKeyDown('dmc-dd-lang')}>
            <button
              className="dd-trig chip-trig" type="button" id="dmc-dd-lang-trig" aria-haspopup="menu"
              aria-expanded={openId === 'dmc-dd-lang'} aria-controls="dmc-dd-lang" onClick={() => toggle('dmc-dd-lang')}
            >
              {LANGS.map(([code, flag]) => <span key={code} className={`${code} flag`} aria-hidden="true">{flag}</span>)}
              {MT_LANG_MENU.filter(([code]) => code === lang).map(([code, flag]) => (
                <span key={code} className="flag mt-flag" aria-hidden="true" data-toolbox="">{flag}</span>
              ))}
              <span className="dd-text">{say(UI.language, lang)}</span>
            </button>
            <div className="dd-menu" id="dmc-dd-lang" role="menu" aria-labelledby="dmc-dd-lang-trig">
              {LANGS.map(([code, flag, name]) => (
                <Radio key={code} attr="data-set-lang" value={code} checked={lang === code} onChoose={() => { setLang(code as Lang); chosen('dmc-dd-lang') }}>
                  <span className="flag" aria-hidden="true">{flag}</span>{` ${name}`}
                </Radio>
              ))}
              <div className="dd-sep" role="separator" data-toolbox="" />
              <div className="dd-label" role="presentation" data-toolbox="">{t('mt_menu_label')}</div>
              {MT_LANG_MENU.map(([code, flag, name]) => (
                <Radio key={code} attr="data-set-lang" value={code} checked={lang === code} toolbox onChoose={() => { setLang(code); chosen('dmc-dd-lang') }}>
                  <span className="flag" aria-hidden="true">{flag}</span>{` ${name}`}
                </Radio>
              ))}
            </div>
          </div>

          <button className="burger chip-trig" type="button" aria-expanded={drawerOpen} aria-controls="dmc-drawer" onClick={onToggleDrawer}>
            <svg className="burger-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            <span className="vh">{say(UI.menu, lang)}</span>
          </button>
        </div>
      </div>
    </header>
  )
}

function Radio({ attr, value, checked, toolbox = false, onChoose, children }: {
  attr: 'data-set-mode' | 'data-set-lang'; value: string; checked: boolean; toolbox?: boolean; onChoose: () => void; children: ReactNode
}) {
  return (
    <button type="button" role="menuitemradio" aria-checked={checked} tabIndex={-1} {...{ [attr]: value }} {...(toolbox ? { 'data-toolbox': '' } : {})} onClick={onChoose}>
      {children}<span className="chk" aria-hidden="true">{'✓'}</span>
    </button>
  )
}

/** A primary item with groups: columns of icon rows, one card on the right. */
function MegaPanel({ item, page, lang }: { item: NavPrimary; page: string; lang: Lang }) {
  const byId = new Map((item.children ?? []).map((c) => [c.id, c]))
  const groups = item.groups ?? []
  const allLabel = groups.find((g) => g.all)?.all
  return (
    <div className="mega-inner" data-cols={groups.length}>
      {groups.map((g, i) => (
        <div className="mega-col" key={i}>
          <div className="mega-head">{say(g.title, lang)}</div>
          <ul>
            {g.items.map((id) => {
              const c = byId.get(id) as NavChild
              return (
                <li key={id}>
                  <NavAnchor item={c} className="mega-item" current={currentState(c, page)}>
                    <MegaIcon name={c.icon} />
                    <span><b>{say(c.label, lang)}</b>{c.sub && <small>{say(c.sub, lang)}</small>}</span>
                  </NavAnchor>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      {item.card && <MegaCard card={item.card} lang={lang} />}
      {allLabel && item.page && item.href && (
        <NavAnchor item={{ href: item.href }} className="mega-all">{`${say(allLabel, lang)} →`}</NavAnchor>
      )}
    </div>
  )
}

function MegaCard({ card, lang }: { card: NavCard; lang: Lang }) {
  const primary = card.primary ? (typeof card.primary === 'object' ? card.primary : (findItem(card.primary) as NavItem)) : null
  return (
    <div className="mega-card">
      <div className="mega-eyebrow">{say(card.eyebrow, lang)}</div>
      <div className="mega-title">{say(card.title, lang)}</div>
      {card.body && <p>{say(card.body, lang)}</p>}
      {(primary || card.link) && (
        <div className="mega-actions">
          {primary && (
            // navmodel.js gives the card button target and rel for another site, but not the "ext" class.
            <NavAnchor item={primary} className="btn btn-primary btn-sm" noExtClass>{say(card.primaryLabel ?? primary.label, lang)}</NavAnchor>
          )}
          {card.link && (
            <a className="btn btn-sm" href={card.link.href} target="_blank" rel="noopener">{`${say(card.link.label, lang)} ↗`}</a>
          )}
        </div>
      )}
    </div>
  )
}
