// One block for every command or config the visitor is meant to paste: the text and a Copy button.
import CopyButton from './CopyButton'

interface CodeBlockProps {
  code: string
  /** Optional caption above the block. */
  caption?: string
  className?: string
}

export default function CodeBlock({ code, caption, className = '' }: CodeBlockProps) {
  return (
    <div className={`code-block${className ? ` ${className}` : ''}`}>
      <div className="code-block-bar">
        {caption && <span className="code-block-caption">{caption}</span>}
        <CopyButton text={code} />
      </div>
      <pre><code>{code}</code></pre>
    </div>
  )
}
