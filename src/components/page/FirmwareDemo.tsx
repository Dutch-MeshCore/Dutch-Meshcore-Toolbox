// A page of the firmware with a made-up radio or node behind it (a folder in public/). It loads after a click, in a
// frame that cannot reach this site.
import { useState } from 'react'

interface Props {
  /** Folder in public/ that holds the demo. */
  folder: string
  /** The ways to start it: the text on the button and the query of the page. */
  starts: { label: string; query: string }[]
  /** Name of the frame, for screen readers. */
  title: string
  /** Text of the link that opens the demo outside the frame. */
  openFull: string
}

export default function FirmwareDemo({ folder, starts, title, openFull }: Props) {
  // `run` makes every click a new frame, so the demo starts over.
  const [open, setOpen] = useState<{ query: string; run: number } | null>(null)
  const address = (query: string) => `${import.meta.env.BASE_URL}${folder}/index.html${query}`
  return (
    <>
      {open && (
        <iframe
          key={open.run} className="firmware-demo" src={address(open.query)} title={title} allow="clipboard-write"
          sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-popups"
        />
      )}
      <div className="gs-links">
        {(starts.length > 1 || !open) && starts.map(({ label, query }) => (
          <button
            key={query} type="button" className="btn" aria-pressed={starts.length > 1 ? open?.query === query : undefined}
            onClick={() => setOpen(last => ({ query, run: (last?.run ?? 0) + 1 }))}
          >
            {label}
          </button>
        ))}
        <a className="btn btn-sm" href={address(open?.query ?? starts[0].query)} target="_blank" rel="noopener noreferrer">{openFull}</a>
      </div>
    </>
  )
}
