// The display settings (text size, font, text spacing, motion, contrast, link underlines) as radio groups.
// Shown in the header's accessibility dialog (A11yDialog). The settings live in src/lib/a11y-prefs.js and
// apply at once; they are stored in this browser only. The styles that carry them out are in src/styles/a11y.css.
import { useSyncExternalStore } from 'react'
import { useA11yPrefs, type A11yPrefs } from '../../lib/a11yPrefs'
import type { A11yCopy } from './a11yCopy'

/** Whether a media query matches now, kept up to date. */
function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      if (typeof window.matchMedia !== 'function') return () => {}
      const mq = window.matchMedia(query)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => typeof window.matchMedia === 'function' && window.matchMedia(query).matches,
  )
}

interface Choice<K extends keyof A11yPrefs> { value: A11yPrefs[K]; label: string; sample?: string; className?: string }

function Options<K extends keyof A11yPrefs>({ name, legend, hint, choices, value, onChange, note }: {
  name: K; legend: string; hint: string; choices: Choice<K>[]; value: A11yPrefs[K]
  onChange: (v: A11yPrefs[K]) => void; note?: string | false
}) {
  const hintId = `a11y-${name}-hint`
  return (
    <fieldset className="a11y-field" aria-describedby={hintId}>
      <legend>{legend}</legend>
      <p className="hint" id={hintId}>{hint}{note ? ` ${note}` : ''}</p>
      <div className="a11y-choices">
        {choices.map((c) => (
          <label key={c.value} className="a11y-choice">
            <input type="radio" name={`a11y-${name}`} value={c.value} checked={value === c.value} onChange={() => onChange(c.value)} />
            <span className={c.className}>{c.label}{c.sample && <small> {c.sample}</small>}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default function A11ySettings({ c }: { c: A11yCopy }) {
  const { prefs, set, reset } = useA11yPrefs()
  const systemReduce = useMedia('(prefers-reduced-motion: reduce)')
  const systemContrast = useMedia('(prefers-contrast: more)')

  return (
    <>
      <Options
        name="text" legend={c.text} hint={c.textHint} value={prefs.text} onChange={(v) => set({ text: v })}
        choices={[
          { value: '100', label: c.text100, sample: '100%' },
          { value: '115', label: c.text115, sample: '115%' },
          { value: '130', label: c.text130, sample: '130%' },
          { value: '150', label: c.text150, sample: '150%' },
        ]}
      />
      <Options
        name="font" legend={c.font} hint={c.fontHint} value={prefs.font} onChange={(v) => set({ font: v })}
        choices={[
          { value: 'default', label: c.fontDefault, className: 'a11y-face-plex' },
          { value: 'opendyslexic', label: c.fontDyslexic, className: 'a11y-face-opendyslexic' },
          { value: 'atkinson', label: c.fontAtkinson, className: 'a11y-face-atkinson' },
        ]}
      />
      <Options
        name="spacing" legend={c.spacing} hint={c.spacingHint} value={prefs.spacing} onChange={(v) => set({ spacing: v })}
        choices={[{ value: 'default', label: c.spacingDefault }, { value: 'wide', label: c.spacingWide }]}
      />
      <Options
        name="motion" legend={c.motion} hint={c.motionHint} value={prefs.motion} onChange={(v) => set({ motion: v })}
        note={prefs.motion === 'system' && systemReduce && c.systemOn}
        choices={[{ value: 'system', label: c.motionSystem }, { value: 'reduce', label: c.motionReduce }]}
      />
      <Options
        name="contrast" legend={c.contrast} hint={c.contrastHint} value={prefs.contrast} onChange={(v) => set({ contrast: v })}
        note={prefs.contrast === 'system' && systemContrast && c.systemOn}
        choices={[{ value: 'system', label: c.contrastSystem }, { value: 'more', label: c.contrastMore }]}
      />
      <Options
        name="links" legend={c.links} hint={c.linksHint} value={prefs.links} onChange={(v) => set({ links: v })}
        choices={[{ value: 'auto', label: c.linksAuto }, { value: 'underline', label: c.linksUnderline }]}
      />
      <div className="a11y-actions">
        <button type="button" className="btn btn-sm" onClick={reset}>{c.reset}</button>
        <p className="hint">{c.themeNote}</p>
      </div>
    </>
  )
}
