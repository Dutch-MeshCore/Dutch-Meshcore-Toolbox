// A small Copy button: the label says "Copied" for two seconds, announced politely.
// If the browser refuses the clipboard, nothing changes: no error, no false "Copied".
import { useEffect, useRef, useState } from 'react'
import { useLang } from '../../hooks/useLang'
import { copyText } from '../../utils/clipboard'

interface CopyButtonProps {
  text: string
  /** Replaces the word "Copy" (for example "Copy all"). */
  label?: string
  className?: string
  /** "primary" is the filled, full-size button (Copy all); the default is the small one next to a line. */
  variant?: 'small' | 'primary'
  disabled?: boolean
}

export const COPIED_MS = 2000

export default function CopyButton({ text, label, className = '', variant = 'small', disabled = false }: CopyButtonProps) {
  const { t } = useLang()
  const [done, setDone] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy() {
    if (!(await copyText(text))) return
    setDone(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setDone(false), COPIED_MS)
  }

  return (
    <button
      type="button"
      className={`btn ${variant === 'primary' ? 'btn-primary' : 'btn-sm'} copy-btn${done ? ' copied' : ''}${className ? ` ${className}` : ''}`}
      aria-live="polite"
      disabled={disabled}
      onClick={copy}
    >
      {done ? t('copy_done') : (label ?? t('copy_btn'))}
    </button>
  )
}
