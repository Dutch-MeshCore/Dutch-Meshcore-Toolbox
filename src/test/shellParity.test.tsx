// Drift guard: the React shell must emit the same markup as the vendored navmodel.js builders
// (src/shell/navmodel.js, the source every sister site renders from), for the same menu data.
// Compared: element names, class names, ids, roles, ARIA and data attributes, link targets and text.
import { describe, it, expect, afterEach } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { HashRouter } from 'react-router-dom'
import '../shell/navmodel.js'
import { LangProvider } from '../hooks/useLang'
import { setLang, setMode } from '../shell/preferences'
import { NAV } from '../shell/nav'
import type { Lang } from '../i18n'
import ShellHeader from '../components/layout/ShellHeader'
import ShellDrawer from '../components/layout/ShellDrawer'
import ShellFooter from '../components/layout/ShellFooter'

interface Canon { tag: string; attrs: Record<string, string>; children: (Canon | string)[] }

/** A tree reduced to what the stylesheet and assistive technology see; toolbox-only parts (data-toolbox) left out. */
function canon(el: Element): Canon {
  const attrs: Record<string, string> = {}
  for (const name of el.getAttributeNames().sort()) {
    if (name === 'data-discover') continue // React Router 7 puts this on every <Link>; nothing styles or reads it here
    let value = el.getAttribute(name) ?? ''
    if (name === 'class') {
      value = value.split(/\s+/).filter(Boolean).sort().join(' ')
      if (!value) continue
    }
    attrs[name] = value
  }
  const children: (Canon | string)[] = []
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? ''
      if (!text) continue
      const last = children[children.length - 1]
      if (typeof last === 'string') children[children.length - 1] = last + text
      else children.push(text)
    } else if (node.nodeType === Node.ELEMENT_NODE && !(node as Element).hasAttribute('data-toolbox')) {
      children.push(canon(node as Element))
    }
  }
  return { tag: el.tagName.toLowerCase(), attrs, children }
}

/** navmodel.js output as a tree, with the radio checks set the way shell.js syncChecks does. */
function expected(html: string, lang: Lang, mode: string): Canon {
  const host = document.createElement('div')
  host.innerHTML = html
  host.querySelectorAll('[data-set-mode]').forEach((b) => b.setAttribute('aria-checked', String(b.getAttribute('data-set-mode') === mode)))
  host.querySelectorAll('[data-set-lang]').forEach((b) => b.setAttribute('aria-checked', String(b.getAttribute('data-set-lang') === lang)))
  return canon(host.firstElementChild as Element)
}

const PAGES = [
  { page: '', section: '' },
  { page: 'getting-started', section: 'start' },
  { page: 'flasher', section: 'firmware' },
  { page: 'flasher-console', section: 'firmware' },
  { page: 'usb-config', section: 'guides' },
  { page: 'connected-projects', section: 'connected' },
]
const LANGS: Lang[] = ['nl', 'en', 'de']

function renderShell(ui: React.ReactElement) {
  return render(<LangProvider><HashRouter>{ui}</HashRouter></LangProvider>)
}

afterEach(() => {
  cleanup()
  act(() => { setLang('en'); setMode('system') })
})

describe('React shell matches navmodel.js', () => {
  for (const lang of LANGS) {
    for (const { page, section } of PAGES) {
      const name = `${lang} / ${page || 'home'}`
      const ctx = { page, section, mode: 'live' as const, lang }

      it(`header: ${name}`, () => {
        act(() => { setLang(lang); setMode('dark') })
        const { container } = renderShell(<ShellHeader page={page} section={section} drawerOpen={false} onToggleDrawer={() => {}} />)
        expect(canon(container.firstElementChild as Element)).toEqual(expected(globalThis.DMCNav.headerHTML(NAV, ctx), lang, 'dark'))
      })

      it(`drawer: ${name}`, () => {
        act(() => { setLang(lang) })
        const { container } = renderShell(<ShellDrawer page={page} section={section} onNavigate={() => {}} />)
        expect(canon(container.firstElementChild as Element)).toEqual(expected(globalThis.DMCNav.drawerHTML(NAV, ctx), lang, 'system'))
      })
    }

    it(`footer: ${lang}`, () => {
      act(() => { setLang(lang) })
      const { container } = renderShell(<ShellFooter />)
      expect(canon(container.firstElementChild as Element)).toEqual(expected(globalThis.DMCNav.footerHTML(NAV, { mode: 'live', lang }), lang, 'system'))
    })
  }

  it('the toolbox has no app row (navmodel.js appRowHTML is empty for it)', () => {
    expect(globalThis.DMCNav.appRowHTML(NAV, { page: 'flasher', section: 'firmware', mode: 'live', lang: 'en' })).toBe('')
  })
})
