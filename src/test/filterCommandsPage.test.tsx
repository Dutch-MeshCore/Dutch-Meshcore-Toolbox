// The page with the most used filter commands: every command must work on the firmware it names.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import FilterCommandsPage, { pageSections } from '../pages/FilterCommandsPage'
import { LIMITS, RECIPE_GROUPS, SYNTAX } from '../data/filterRecipes'
import { sectionsOf } from '../components/search/pageSections'

const recipes = RECIPE_GROUPS.flatMap(g => g.recipes)
const lines = recipes.flatMap(r => [r.code, r.undo ?? ''].join('\n').split('\n').filter(Boolean).map(cmd => ({ cmd, since: r.since, id: r.id })))
const extended = (p: string) => /[[{|\\$]/.test(p)

beforeEach(() => { Element.prototype.scrollIntoView = vi.fn() })

const show = (lang: string) => {
  localStorage.setItem('meshcore-lang', lang)
  return render(<LangProvider><MemoryRouter><FilterCommandsPage /></MemoryRouter></LangProvider>)
}

describe('the recipes', () => {
  it('have unique ids and only filter commands', () => {
    expect(new Set(recipes.map(r => r.id)).size).toBe(recipes.length)
    for (const { cmd, id } of lines) expect(cmd, id).toMatch(/^filter( |$)/)
  })

  it('use patterns that fit the stable firmware', () => {
    for (const { cmd, id } of lines) {
      const m = /^filter (sender|text|allow) (?:add|remove) (\S+)/.exec(cmd)
      if (m) expect(new TextEncoder().encode(m[2]).length, `${id}: ${cmd}`).toBeLessThanOrEqual(m[1] === 'text' ? 23 : 15)
    }
  })

  it('name v1.19.0.1 for everything older firmware does not have', () => {
    for (const { cmd, since, id } of lines) {
      const pattern = /^filter (?:sender|text) (?:add|remove) (\S+)/.exec(cmd)?.[1] ?? ''
      if (extended(pattern) || /^filter (allow|snr)/.test(cmd)) expect(since, `${id}: ${cmd}`).toBe('v1.19.0.1')
    }
    for (const s of SYNTAX) expect(s.since, s.write).toBe(extended(s.example) ? 'v1.19.0.1' : 'v1.18.0.1')
  })

  it.each(['nl', 'en', 'de'] as const)('say that rules need the filter on, and what switching it on does (%s)', lang => {
    for (const id of ['sender', 'channel']) expect(RECIPE_GROUPS.find(g => g.id === id)?.note?.[lang], id).toContain('filter on')
    const basic = recipes.find(r => r.id === 'basic')!
    expect(basic.text[lang]).toMatch(/\b8 hops/i)
    expect(basic.since).toBe('v1.18.0.1') // v1.17.1 drops all of Public while the clock is not set
  })

  it('say how to take back every rule they add', () => {
    for (const r of recipes.filter(x => / add /.test(x.code))) expect(r.undo, r.id).toMatch(/ remove /)
  })
})

describe('the page', () => {
  it.each(['nl', 'en', 'de'])('shows every recipe with its firmware in %s', lang => {
    const { container } = show(lang)
    const blocks = [...container.querySelectorAll('.code-block code')].map(x => x.textContent)
    for (const r of recipes) expect(blocks, r.id).toContain(r.code)
    for (const r of recipes) {
      const el = container.querySelector(`[data-recipe="${r.id}"]`) as HTMLElement
      expect(within(el).getByText(new RegExp(r.since.replace(/\./g, '\\.')))).toBeInTheDocument()
    }
  })

  it('shows the syntax and what each firmware takes', () => {
    show('en')
    for (const s of SYNTAX) expect(screen.getAllByText(s.example, { selector: 'code' }).length).toBeGreaterThan(0)
    for (const l of LIMITS) expect(screen.getByRole('row', { name: new RegExp(l.firmware.en.replace(/[.()]/g, '\\$&')) })).toBeInTheDocument()
  })

  it('has its sections in the search', () => {
    expect(sectionsOf('/filter-commands', 'nl')).toEqual(pageSections('nl'))
    expect(pageSections('nl').map(s => s.id)).toEqual(['type', ...RECIPE_GROUPS.map(g => g.id), 'syntax', 'limits', 'answers', 'more'])
  })
})
