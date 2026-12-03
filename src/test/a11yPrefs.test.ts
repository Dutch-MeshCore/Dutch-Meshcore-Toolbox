// The toolbox's display preferences (src/lib/a11y-prefs.js): stored, applied on <html>, reset.
import { describe, it, expect, beforeEach } from 'vitest'
import { getA11yPrefs, resetA11yPrefs, setA11yPrefs, onA11yPrefs } from '../lib/a11yPrefs'

const html = document.documentElement
const KEY = 'dmc-toolbox-a11y'

describe('display preferences', () => {
  beforeEach(() => { resetA11yPrefs(); localStorage.clear() })

  it('starts at the defaults with no attributes and nothing stored', () => {
    expect(getA11yPrefs()).toEqual({ text: '100', font: 'default', spacing: 'default', motion: 'system', contrast: 'system', links: 'auto' })
    for (const a of ['data-text-size', 'data-font', 'data-spacing', 'data-motion', 'data-contrast', 'data-links']) expect(html.hasAttribute(a)).toBe(false)
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('applies a choice on <html> and stores it', () => {
    setA11yPrefs({ text: '130', font: 'opendyslexic', spacing: 'wide', motion: 'reduce', contrast: 'more', links: 'underline' })
    expect(html.getAttribute('data-font')).toBe('opendyslexic')
    expect(html.getAttribute('data-spacing')).toBe('wide')
    expect(html.getAttribute('data-text-size')).toBe('130')
    expect(html.getAttribute('data-motion')).toBe('reduce')
    expect(html.getAttribute('data-contrast')).toBe('more')
    expect(html.getAttribute('data-links')).toBe('underline')
    expect(JSON.parse(localStorage.getItem(KEY) as string)).toMatchObject({ text: '130', links: 'underline' })
  })

  it('keeps the other choices when one changes', () => {
    setA11yPrefs({ text: '115' })
    setA11yPrefs({ links: 'underline' })
    expect(getA11yPrefs()).toMatchObject({ text: '115', links: 'underline' })
  })

  it('clears the attributes and the stored value on reset', () => {
    setA11yPrefs({ text: '150', contrast: 'more' })
    resetA11yPrefs()
    expect(html.hasAttribute('data-text-size')).toBe(false)
    expect(html.hasAttribute('data-contrast')).toBe(false)
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('ignores unknown or broken stored values', () => {
    const api = globalThis.DMCA11y
    localStorage.setItem(KEY, JSON.stringify({ text: '999', motion: 'reduce', evil: 'x' }))
    expect(api.read(localStorage)).toEqual({ ...api.DEFAULTS, motion: 'reduce' })
    localStorage.setItem(KEY, '{not json')
    expect(api.read(localStorage)).toEqual(api.DEFAULTS)
  })

  it('restores a stored choice on boot', () => {
    localStorage.setItem(KEY, JSON.stringify({ text: '115', links: 'underline' }))
    globalThis.DMCA11y.boot(window)
    expect(html.getAttribute('data-text-size')).toBe('115')
    expect(html.getAttribute('data-links')).toBe('underline')
  })

  it('tells listeners about a change', () => {
    let calls = 0
    const off = onA11yPrefs(() => { calls++ })
    setA11yPrefs({ motion: 'reduce' })
    off()
    setA11yPrefs({ motion: 'system' })
    expect(calls).toBe(1)
  })
})
