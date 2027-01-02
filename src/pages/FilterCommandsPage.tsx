// The most used packet filter commands, ready to copy, by what you want to do. The full story is
// in the filter guide; this page is the short one.
import { defineCopy, pickCopy, sayLabel } from '../locales'
import { Link } from 'react-router-dom'
import { useLang } from '../hooks/useLang'
import type { Lang } from '../i18n'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'
import CodeBlock from '../components/page/CodeBlock'
import CopyButton from '../components/page/CopyButton'
import OnThisPage, { type PageSection } from '../components/page/OnThisPage'
import { ANSWERS, LIMITS, RECIPE_GROUPS, SYNTAX } from '../data/filterRecipes'

const copy = defineCopy('filterCommands', {
  en: {
    lead: 'The filter commands you need most, by what you want to do. Copy one, change the name or number, and send it to your repeater.',
    scope: 'The filter decides what your repeater relays. People can still get a message through another repeater, and your own companion still shows it when it hears the sender or another repeater.',
    type_h: 'Where do I type this?',
    type_app: 'In the MeshCore app: open your repeater, log in with the admin password, and use its command line.',
    type_usb: 'Or connect the repeater over USB and use the serial console.',
    type_line: 'Send one line at a time and wait for the answer. Changes are kept after a restart.',
    type_ver: 'Which firmware do you have? Send this. Each block below names the oldest version it works on.',
    console: 'Serial console',
    from: 'from {v}',
    undo: 'Undo:',
    syntax_h: 'Patterns for names and texts',
    syntax: 'A sender pattern must match the whole name, a text pattern can be anywhere in the message. Capitals count.',
    syntax_old: 'Firmware v1.19.0 and older accepts the newer signs without an error, but reads them as ordinary characters. Such a rule never stops anything.',
    write: 'Write', means: 'Meaning', example: 'Example', firmware: 'Firmware',
    limits_h: 'What fits on which firmware',
    l_syntax: 'Patterns', l_sender: 'Sender, characters', l_text: 'Text, characters', l_rules: 'Rules: sender + text',
    answers_h: 'What does the answer mean?',
    answer: 'Answer',
    more_h: 'More',
    guide: 'How the filter works', cli: 'Put settings together', templates: 'Ready-made templates', wiki: 'All commands',
  },
  nl: {
    lead: 'De filtercommando\'s die je het meest nodig hebt, op wat je wilt doen. Kopieer er een, pas de naam of het getal aan en stuur hem naar je repeater.',
    scope: 'Het filter bepaalt wat jouw repeater doorstuurt. Anderen kunnen een bericht nog via een andere repeater krijgen, en je eigen companion toont het nog als hij de afzender of een andere repeater hoort.',
    type_h: 'Waar typ ik dit?',
    type_app: 'In de MeshCore-app: open je repeater, log in met het adminwachtwoord en gebruik de opdrachtregel.',
    type_usb: 'Of sluit de repeater via USB aan en gebruik de seriële console.',
    type_line: 'Stuur één regel tegelijk en wacht op het antwoord. Wijzigingen blijven bewaard na een herstart.',
    type_ver: 'Welke firmware heb je? Stuur dit. Bij elk blok hieronder staat de oudste versie waarop het werkt.',
    console: 'Seriële console',
    from: 'vanaf {v}',
    undo: 'Terugdraaien:',
    syntax_h: 'Patronen voor namen en teksten',
    syntax: 'Een afzenderpatroon moet op de hele naam passen, een tekstpatroon mag overal in het bericht staan. Hoofdletters tellen mee.',
    syntax_old: 'Firmware v1.19.0 en ouder neemt de nieuwere tekens zonder foutmelding aan, maar leest ze als gewone tekens. Zo\'n regel houdt nooit iets tegen.',
    write: 'Schrijf', means: 'Betekenis', example: 'Voorbeeld', firmware: 'Firmware',
    limits_h: 'Wat past op welke firmware',
    l_syntax: 'Patronen', l_sender: 'Afzender, tekens', l_text: 'Tekst, tekens', l_rules: 'Regels: afzender + tekst',
    answers_h: 'Wat betekent het antwoord?',
    answer: 'Antwoord',
    more_h: 'Meer',
    guide: 'Hoe het filter werkt', cli: 'Instellingen samenstellen', templates: 'Kant-en-klare sjablonen', wiki: 'Alle commando\'s',
  },
  de: {
    lead: 'Die Filterbefehle, die du am meisten brauchst, nach dem, was du tun willst. Kopiere einen, ändere den Namen oder die Zahl und sende ihn an deinen Repeater.',
    scope: 'Der Filter bestimmt, was dein Repeater weiterleitet. Andere können eine Nachricht noch über einen anderen Repeater bekommen, und dein eigener Companion zeigt sie noch, wenn er den Absender oder einen anderen Repeater hört.',
    type_h: 'Wo gebe ich das ein?',
    type_app: 'In der MeshCore-App: öffne deinen Repeater, melde dich mit dem Admin-Passwort an und nutze die Befehlszeile.',
    type_usb: 'Oder schließe den Repeater per USB an und nutze die serielle Konsole.',
    type_line: 'Sende eine Zeile nach der anderen und warte auf die Antwort. Änderungen bleiben nach einem Neustart erhalten.',
    type_ver: 'Welche Firmware hast du? Sende das. Bei jedem Block unten steht die älteste Version, auf der er funktioniert.',
    console: 'Serielle Konsole',
    from: 'ab {v}',
    undo: 'Zurücknehmen:',
    syntax_h: 'Muster für Namen und Texte',
    syntax: 'Ein Absendermuster muss auf den ganzen Namen passen, ein Textmuster darf überall in der Nachricht stehen. Groß- und Kleinschreibung zählt.',
    syntax_old: 'Firmware v1.19.0 und älter nimmt die neueren Zeichen ohne Fehlermeldung an, liest sie aber als gewöhnliche Zeichen. So eine Regel hält nie etwas auf.',
    write: 'Schreib', means: 'Bedeutung', example: 'Beispiel', firmware: 'Firmware',
    limits_h: 'Was auf welche Firmware passt',
    l_syntax: 'Muster', l_sender: 'Absender, Zeichen', l_text: 'Text, Zeichen', l_rules: 'Regeln: Absender + Text',
    answers_h: 'Was bedeutet die Antwort?',
    answer: 'Antwort',
    more_h: 'Mehr',
    guide: 'Wie der Filter funktioniert', cli: 'Einstellungen zusammenstellen', templates: 'Fertige Vorlagen', wiki: 'Alle Befehle',
  },
} as const)

/** The sections of the page, also used by the search. */
export function pageSections(lang: Lang): PageSection[] {
  const c = pickCopy(copy, lang)
  return [
    { id: 'type', title: c.type_h },
    ...RECIPE_GROUPS.map(g => ({ id: g.id, title: sayLabel(g.title, lang) })),
    { id: 'syntax', title: c.syntax_h },
    { id: 'limits', title: c.limits_h },
    { id: 'answers', title: c.answers_h },
    { id: 'more', title: c.more_h },
  ]
}

export default function FilterCommandsPage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const from = (v: string) => c.from.replace('{v}', v)
  return (
    <PageLayout>
      <PageHead lead={c.lead} />
      <div className="note"><span>ℹ</span><p>{c.scope}</p></div>
      <OnThisPage sections={pageSections(lang)} />

      <div className="panel">
        <SectionHeading id="type" className="panel-legend">{c.type_h}</SectionHeading>
        <p>{c.type_app}</p>
        <p>{c.type_usb} <Link to="/flasher?console=1">{c.console} →</Link></p>
        <p>{c.type_line}</p>
        <p>{c.type_ver}</p>
        <CodeBlock code="ver" />
      </div>

      {RECIPE_GROUPS.map(g => (
        <div key={g.id} className="panel">
          <SectionHeading id={g.id} className="panel-legend">{sayLabel(g.title, lang)}</SectionHeading>
          {g.note && <p className="note">{sayLabel(g.note, lang)}</p>}
          {g.recipes.map(r => (
            <div key={r.id} className="recipe" data-recipe={r.id}>
              <h3 className="section-title">{sayLabel(r.title, lang)}</h3>
              <p>{sayLabel(r.text, lang)}</p>
              <CodeBlock code={r.code} caption={from(r.since)} />
              {r.undo && <p className="field-hint recipe-undo">{c.undo} <code>{r.undo}</code> <CopyButton text={r.undo} /></p>}
            </div>
          ))}
        </div>
      ))}

      <div className="panel">
        <SectionHeading id="syntax" className="panel-legend">{c.syntax_h}</SectionHeading>
        <p>{c.syntax}</p>
        <div className="list-wrap">
          <table className="filter-type-table">
            <thead><tr><th>{c.write}</th><th>{c.means}</th><th>{c.example}</th><th>{c.firmware}</th></tr></thead>
            <tbody>
              {SYNTAX.map(s => (
                <tr key={s.write}><td><code>{s.write}</code></td><td>{sayLabel(s.text, lang)}</td><td><code>{s.example}</code></td><td>{from(s.since)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note mt-5">{c.syntax_old}</p>
      </div>

      <div className="panel">
        <SectionHeading id="limits" className="panel-legend">{c.limits_h}</SectionHeading>
        <div className="list-wrap">
          <table className="filter-type-table">
            <thead><tr><th>{c.firmware}</th><th>{c.l_syntax}</th><th>{c.l_sender}</th><th>{c.l_text}</th><th>{c.l_rules}</th></tr></thead>
            <tbody>
              {LIMITS.map(l => (
                <tr key={l.firmware.en}><td>{sayLabel(l.firmware, lang)}</td><td>{sayLabel(l.syntax, lang)}</td><td>{l.sender}</td><td>{l.text}</td><td>{l.rules}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <SectionHeading id="answers" className="panel-legend">{c.answers_h}</SectionHeading>
        <div className="list-wrap">
          <table className="filter-type-table">
            <thead><tr><th>{c.answer}</th><th>{c.means}</th></tr></thead>
            <tbody>{ANSWERS.map(a => <tr key={a.answer}><td><code>{a.answer}</code></td><td>{sayLabel(a.text, lang)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <SectionHeading id="more" className="panel-legend">{c.more_h}</SectionHeading>
        <div className="gs-links">
          <Link className="btn btn-sm" to="/filter-templates">{c.templates}</Link>
          <Link className="btn btn-sm" to="/filter-cli">{c.cli}</Link>
          <Link className="btn btn-sm" to="/filter-guide">{c.guide}</Link>
          <Link className="btn btn-sm" to="/cli-wiki">{c.wiki}</Link>
        </div>
      </div>
    </PageLayout>
  )
}
