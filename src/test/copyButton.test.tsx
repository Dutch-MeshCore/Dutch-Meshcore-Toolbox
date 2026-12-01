// The Copy button: "Copied" for two seconds, announced politely, silent when the clipboard is refused.
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { LangProvider } from '../hooks/useLang'
import { setLang } from '../shell/preferences'
import CodeBlock from '../components/page/CodeBlock'

function setClipboard(writeText: (t: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
}

beforeEach(() => {
  vi.useFakeTimers()
  act(() => setLang('en'))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function renderBlock() {
  return render(<LangProvider><CodeBlock code={'filter on\nfilter hash 1'} /></LangProvider>)
}

describe('CodeBlock', () => {
  it('shows the code and a Copy button that announces politely', () => {
    renderBlock()
    expect(screen.getByText(/filter hash 1/)).toBeInTheDocument()
    const btn = screen.getByRole('button', { name: 'Copy' })
    expect(btn).toHaveAttribute('aria-live', 'polite')
  })

  it('copies the whole block, says Copied for two seconds, then Copy again', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    setClipboard(writeText)
    renderBlock()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy' })) })
    expect(writeText).toHaveBeenCalledWith('filter on\nfilter hash 1')
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(1900) })
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(200) })
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
  })

  it('is silent when the browser refuses the clipboard', async () => {
    setClipboard(() => Promise.reject(new Error('denied')))
    renderBlock()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy' })) })
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
    expect(screen.queryByText('Copied')).toBeNull()
  })

  it('has its label in the chosen language', () => {
    act(() => setLang('nl'))
    renderBlock()
    expect(screen.getByRole('button', { name: 'Kopieer' })).toBeInTheDocument()
  })
})
