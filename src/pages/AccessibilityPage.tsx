// Accessibility: display settings (text size, font, text spacing, motion, contrast, link underlines) and what the toolbox does
// for keyboard and screen reader users. The settings live in src/lib/a11y-prefs.js and apply at once; they
// are stored in this browser only. The styles that carry them out are in src/styles/a11y.css.
import { useSyncExternalStore } from 'react'
import { useLang } from '../hooks/useLang'
import { useA11yPrefs, type A11yPrefs } from '../lib/a11yPrefs'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'
import type { BaseLang } from '../i18n'
import { defineCopy, pickCopy } from '../locales'

const ISSUES = 'https://github.com/Dutch-MeshCore/Dutch-Meshcore-Toolbox/issues'

const copy = defineCopy('accessibility', {
  nl: {
    intro: 'Pas de weergave aan je eigen behoefte aan. Je keuzes gelden meteen en worden alleen in deze browser bewaard.',
    settings: 'Weergave',
    text: 'Tekstgrootte',
    textHint: 'Vergroot alle tekst. De lettergrootte die je in je browser hebt ingesteld telt ook mee.',
    text100: 'Standaard', text115: 'Groot', text130: 'Groter', text150: 'Grootst',
    font: 'Lettertype',
    fontHint: 'Een lettertype dat voor jou makkelijker leest, bijvoorbeeld bij dyslexie. Code en commando’s blijven in een vaste breedte.',
    fontDefault: 'Standaard (IBM Plex Sans)', fontDyslexic: 'OpenDyslexic', fontAtkinson: 'Atkinson Hyperlegible',
    spacing: 'Tekstafstand',
    spacingHint: 'Meer ruimte tussen letters, woorden en regels.',
    spacingDefault: 'Standaard', spacingWide: 'Ruimer',
    motion: 'Beweging',
    motionHint: 'Zet animaties en overgangen uit.',
    motionSystem: 'Volg mijn systeem', motionReduce: 'Minder beweging',
    contrast: 'Contrast',
    contrastHint: 'Grijze tekst krijgt de volle tekstkleur en randen worden sterker.',
    contrastSystem: 'Volg mijn systeem', contrastMore: 'Meer contrast',
    links: 'Links',
    linksHint: 'Onderstreep links, zodat je ze niet alleen aan de kleur herkent.',
    linksAuto: 'Standaard', linksUnderline: 'Altijd onderstrepen',
    systemOn: 'Je systeem vraagt hier nu om.',
    reset: 'Alles terugzetten',
    themeNote: 'Donker of licht kies je met de themaknop rechtsboven.',
    doesH: 'Wat de toolbox al doet',
    does: [
      'Alles is met het toetsenbord te bedienen, met een zichtbare focusrand. De eerste Tab-toets biedt “Naar de inhoud” aan.',
      'Menu’s en dialogen gebruiken de juiste ARIA-rollen en sluiten met Escape.',
      'Tekstkleuren halen in donker en licht minstens WCAG AA (4,5:1); dat wordt bij elke wijziging getest.',
      'Wie in het besturingssysteem om minder beweging of meer contrast vraagt, krijgt dat hier vanzelf.',
    ],
    problemH: 'Loop je ergens tegenaan?',
    problem: 'Werkt iets niet met je toetsenbord, schermlezer of vergroting? Meld het als issue op GitHub, dan lossen we het op.',
    problemLink: 'Meld een probleem',
  },
  en: {
    intro: 'Adjust the display to what works for you. Your choices apply at once and are kept in this browser only.',
    settings: 'Display',
    text: 'Text size',
    textHint: 'Makes all text larger. The font size set in your browser counts too.',
    text100: 'Default', text115: 'Large', text130: 'Larger', text150: 'Largest',
    font: 'Font',
    fontHint: 'A typeface that reads more easily for you, for example with dyslexia. Code and commands keep a fixed width.',
    fontDefault: 'Default (IBM Plex Sans)', fontDyslexic: 'OpenDyslexic', fontAtkinson: 'Atkinson Hyperlegible',
    spacing: 'Text spacing',
    spacingHint: 'More room between letters, words and lines.',
    spacingDefault: 'Default', spacingWide: 'Wider',
    motion: 'Motion',
    motionHint: 'Turns off animations and transitions.',
    motionSystem: 'Follow my system', motionReduce: 'Reduce motion',
    contrast: 'Contrast',
    contrastHint: 'Grey text gets the full text colour and borders get stronger.',
    contrastSystem: 'Follow my system', contrastMore: 'More contrast',
    links: 'Links',
    linksHint: 'Underlines links, so you do not have to tell them apart by colour alone.',
    linksAuto: 'Default', linksUnderline: 'Always underline',
    systemOn: 'Your system is asking for this right now.',
    reset: 'Reset all',
    themeNote: 'Dark or light is chosen with the theme button at the top right.',
    doesH: 'What the toolbox already does',
    does: [
      'Everything works with the keyboard, with a visible focus ring. The first Tab offers “Skip to content”.',
      'Menus and dialogs use the right ARIA roles and close with Escape.',
      'Text colours meet at least WCAG AA (4.5:1) in dark and light; this is tested on every change.',
      'If your operating system asks for reduced motion or more contrast, you get it here automatically.',
    ],
    problemH: 'Running into a problem?',
    problem: 'Does something not work with your keyboard, screen reader or magnifier? Report it as an issue on GitHub and we will fix it.',
    problemLink: 'Report a problem',
  },
  de: {
    intro: 'Passe die Darstellung an deine Bedürfnisse an. Deine Auswahl gilt sofort und wird nur in diesem Browser gespeichert.',
    settings: 'Darstellung',
    text: 'Textgröße',
    textHint: 'Vergrößert allen Text. Die in deinem Browser eingestellte Schriftgröße zählt auch.',
    text100: 'Standard', text115: 'Groß', text130: 'Größer', text150: 'Am größten',
    font: 'Schriftart',
    fontHint: 'Eine Schrift, die sich für dich leichter liest, zum Beispiel bei Legasthenie. Code und Befehle behalten eine feste Breite.',
    fontDefault: 'Standard (IBM Plex Sans)', fontDyslexic: 'OpenDyslexic', fontAtkinson: 'Atkinson Hyperlegible',
    spacing: 'Textabstand',
    spacingHint: 'Mehr Platz zwischen Buchstaben, Wörtern und Zeilen.',
    spacingDefault: 'Standard', spacingWide: 'Weiter',
    motion: 'Bewegung',
    motionHint: 'Schaltet Animationen und Übergänge ab.',
    motionSystem: 'Meinem System folgen', motionReduce: 'Weniger Bewegung',
    contrast: 'Kontrast',
    contrastHint: 'Grauer Text bekommt die volle Textfarbe und Ränder werden kräftiger.',
    contrastSystem: 'Meinem System folgen', contrastMore: 'Mehr Kontrast',
    links: 'Links',
    linksHint: 'Unterstreicht Links, damit du sie nicht nur an der Farbe erkennen musst.',
    linksAuto: 'Standard', linksUnderline: 'Immer unterstreichen',
    systemOn: 'Dein System verlangt das gerade.',
    reset: 'Alles zurücksetzen',
    themeNote: 'Dunkel oder hell wählst du mit der Design-Schaltfläche oben rechts.',
    doesH: 'Was die Toolbox schon tut',
    does: [
      'Alles ist mit der Tastatur bedienbar, mit sichtbarem Fokusrahmen. Die erste Tab-Taste bietet „Zum Inhalt“ an.',
      'Menüs und Dialoge nutzen die richtigen ARIA-Rollen und schließen mit Escape.',
      'Textfarben erreichen in dunkel und hell mindestens WCAG AA (4,5:1); das wird bei jeder Änderung getestet.',
      'Wenn dein Betriebssystem weniger Bewegung oder mehr Kontrast verlangt, bekommst du das hier automatisch.',
    ],
    problemH: 'Stößt du auf ein Problem?',
    problem: 'Funktioniert etwas nicht mit Tastatur, Screenreader oder Vergrößerung? Melde es als Issue auf GitHub, dann beheben wir es.',
    problemLink: 'Problem melden',
  },
} as const)

type Copy = (typeof copy)[BaseLang]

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

export default function AccessibilityPage() {
  const { lang } = useLang()
  const c: Copy = pickCopy(copy, lang)
  const { prefs, set, reset } = useA11yPrefs()
  const systemReduce = useMedia('(prefers-reduced-motion: reduce)')
  const systemContrast = useMedia('(prefers-contrast: more)')

  return (
    <PageLayout className="a11y-page">
      <PageHead lead={c.intro} />

      <div className="panel">
        <SectionHeading id="display" className="panel-legend">{c.settings}</SectionHeading>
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
      </div>

      <div className="panel">
        <SectionHeading id="does" className="panel-legend">{c.doesH}</SectionHeading>
        <ul className="a11y-list">{c.does.map((line) => <li key={line}>{line}</li>)}</ul>
      </div>

      <div className="panel">
        <SectionHeading id="problem" className="panel-legend">{c.problemH}</SectionHeading>
        <p>{c.problem}</p>
        <a className="btn btn-sm" href={ISSUES} target="_blank" rel="noopener">{c.problemLink} ↗</a>
      </div>
    </PageLayout>
  )
}
