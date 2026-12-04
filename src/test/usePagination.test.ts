import { describe, it, expect, beforeEach } from 'vitest'
import { useLayoutEffect } from 'react'
import { act, renderHook } from '@testing-library/react'
import { usePagination } from '../hooks/usePagination'

const list = (n: number) => Array.from({ length: n }, (_, i) => i)

beforeEach(() => localStorage.clear())

describe('usePagination', () => {
  it('goes back to page 1 in the same render as new items, not one render later', () => {
    const seen: [number[], number][] = []
    const first = list(120)
    const { result, rerender } = renderHook(({ items }) => {
      const p = usePagination(items)
      // Only what React commits to the screen counts (a render React throws away does not).
      useLayoutEffect(() => { seen.push([items, p.page]) })
      return p
    }, { initialProps: { items: first } })

    act(() => result.current.setPage(2))
    expect(result.current.page).toBe(2)

    const next = list(120)
    rerender({ items: next })
    // Every committed render with the new items shows page 1. An effect that resets afterwards would first render
    // page 2 of the new list, and could undo a click that lands between that render and the effect.
    expect(seen.filter(([items]) => items === next).map(([, page]) => page)).toEqual(
      seen.filter(([items]) => items === next).map(() => 1),
    )
    expect(result.current.page).toBe(1)
  })

  it('keeps the chosen page while the items stay the same', () => {
    const items = list(120)
    const { result, rerender } = renderHook(({ items }) => usePagination(items), { initialProps: { items } })
    act(() => result.current.setPage(2))
    rerender({ items })
    expect(result.current.page).toBe(2)
  })
})
