// `filter echo` of the companion (MeshCore PR #227): the field, and the warning that always comes with it.
import { useLang } from '../../hooks/useLang'
import { defineCopy, pickCopy } from '../../locales'
import { FILTER_ECHO_MAX_MINS } from '../../lib/config/filterCommands'

const copy = defineCopy('filterEcho', {
  en: {
    label: 'Hide repeated messages (echo, minutes, 0 = off)',
    hint: 'Hides a channel message when the same sender and text were already shown on that channel in the last so many minutes (1-1440). Needs a DMC Companion or DMC Companion Observer dev build from January 2027 or later. Meshcomod (EV Fork) has it from pre13.',
    meshTitle: 'This helps only you, not the mesh.',
    mesh: 'Repeated messages are still sent and relayed, and use just as much airtime. Your companion only stops showing them to you.',
    riskTitle: 'You can miss real messages.',
    risk: 'The filter cannot tell a replayed recording from somebody who sends the same text again on purpose. You see it once, and not that it was sent again, also when someone repeats a question or a call for help. In a measurement, 60 minutes also hid about 41% of the messages that people sent again themselves. A shorter time hides fewer of those, but also fewer replays.',
  },
  nl: {
    label: 'Herhaalde berichten verbergen (echo, minuten, 0 = uit)',
    hint: 'Verbergt een kanaalbericht als dezelfde afzender en tekst in de laatste zoveel minuten (1-1440) al op dat kanaal zijn getoond. Heeft een dev-build van de DMC Companion of DMC Companion Observer vanaf januari 2027 nodig. Meshcomod (EV Fork) heeft dit vanaf pre13.',
    meshTitle: 'Dit helpt alleen jou, niet de mesh.',
    mesh: 'Herhaalde berichten worden nog steeds verzonden en doorgestuurd, en kosten evenveel zendtijd. Je companion laat ze alleen niet meer aan jou zien.',
    riskTitle: 'Je kunt echte berichten missen.',
    risk: 'Het filter ziet geen verschil tussen een afgespeelde opname en iemand die dezelfde tekst expres nog eens stuurt. Je ziet het bericht één keer, en niet dat het opnieuw is gestuurd, ook als iemand een vraag of een noodoproep herhaalt. In een meting verborg 60 minuten ook ongeveer 41% van de berichten die mensen zelf opnieuw stuurden. Een kortere tijd verbergt daar minder van, maar ook minder opnames.',
  },
  de: {
    label: 'Wiederholte Nachrichten ausblenden (Echo, Minuten, 0 = aus)',
    hint: 'Blendet eine Kanalnachricht aus, wenn derselbe Absender und Text in den letzten so vielen Minuten (1-1440) auf diesem Kanal schon angezeigt wurden. Braucht einen Dev-Build des DMC Companion oder DMC Companion Observer ab Januar 2027. Meshcomod (EV Fork) hat das ab pre13.',
    meshTitle: 'Das hilft nur dir, nicht dem Mesh.',
    mesh: 'Wiederholte Nachrichten werden weiterhin gesendet und weitergeleitet und kosten genauso viel Sendezeit. Dein Companion zeigt sie dir nur nicht mehr an.',
    riskTitle: 'Du kannst echte Nachrichten verpassen.',
    risk: 'Der Filter erkennt keinen Unterschied zwischen einer abgespielten Aufnahme und jemandem, der denselben Text absichtlich noch einmal sendet. Du siehst die Nachricht einmal, aber nicht, dass sie erneut gesendet wurde, auch wenn jemand eine Frage oder einen Hilferuf wiederholt. In einer Messung blendeten 60 Minuten auch etwa 41% der Nachrichten aus, die Menschen selbst erneut sendeten. Eine kürzere Zeit blendet davon weniger aus, aber auch weniger Aufnahmen.',
  },
})

export function FilterEchoWarning() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  return (
    <div className="note warn mt-5" role="note">
      <div>
        <p><strong>{c.meshTitle}</strong> {c.mesh}</p>
        <p><strong>{c.riskTitle}</strong> {c.risk}</p>
      </div>
    </div>
  )
}

export default function FilterEchoField({ value, onChange }: { value: number; onChange: (mins: number) => void }) {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  return (
    <>
      <div className="field-group mt-5">
        <label htmlFor="filter-echo-mins">{c.label}</label>
        <input
          id="filter-echo-mins"
          type="number" min={0} max={FILTER_ECHO_MAX_MINS}
          value={value}
          onChange={e => onChange(Math.min(FILTER_ECHO_MAX_MINS, Math.max(0, parseInt(e.target.value, 10) || 0)))}
        />
        <span className="field-hint">{c.hint}</span>
      </div>
      <FilterEchoWarning />
    </>
  )
}
