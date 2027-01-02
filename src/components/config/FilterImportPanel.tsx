// The command preview and the "import to radio" flow shared by the filter templates
// page and the geofence generator: commands against the connected radio, the ones its
// firmware lacks listed and skipped, an optional dry run first, private channel keys
// shown and confirmed before anything is sent, and afterwards what the radio really has.
import { defineCopy, pickCopy } from '../../locales'
import { useState } from 'react'
import { useLang } from '../../hooks/useLang'
import CopyButton from '../page/CopyButton'
import type { FilterRadio, useFilterRadio } from '../../hooks/useFilterRadio'
import { ALL_FILTER_FEATURES, defaultFilterSettings, type FilterSettings } from '../../lib/config/filterCommands'
import { planSettings, type TemplatePlan } from '../../lib/config/filterTemplates'
import { checkSent, patternNotes, type SendResult } from '../../lib/config/filterSend'
import { listNamesText, skippedText } from './clippedLists'

const copy = defineCopy('filterImport', {
  en: {
    against: 'Compared with the connected radio.',
    againstDefault: 'Compared with the default settings (no radio connected).',
    noChange: 'Nothing to send: the radio already has these settings.',
    skipped: 'Not supported by this firmware, so not sent:',
    skippedLite: 'Not on this board (a small-flash STM32 build leaves these out), so not sent:',
    dryFirst: 'Dry run first: send "filter dryrun on" before the rest, so the filter only counts drops',
    keysTitle: 'This sends private channel keys',
    keysHint: 'Check that you trust where this came from. The keys go to the radio and are never shown again.',
    keysAck: 'I have seen these keys and want to send them',
    send: 'Send {n} commands',
    cancel: 'Cancel',
    sending: 'Sending {i} of {n}…',
    complete: 'Done: all settings are on the radio. The filter was read back and compared.',
    incomplete: 'Not everything is on the radio. Missing:',
    unknown: 'The radio did not answer after sending, so this could not be checked. Connect again to compare. Not confirmed:',
    unknownOk: 'Every command was answered, but the radio could not be read afterwards. Connect again to compare.',
    refused: 'the radio answered "{reply}"',
    silent: 'no answer from the radio',
    held: 'not sent, because a command it needs failed',
    unsent: 'not sent, because the radio stopped answering',
    ok: 'the radio answered, but does not have it',
    unverified: 'Too long to read back, so only checked by the answers: {lists}.',
    dryOn: 'Dry-run is on: the filter counts what it would drop, but blocks nothing yet. Look at the counts with "filter" and "filter stats sender", and switch dry-run off when they look right.',
    dryOff: 'Switch dry-run off',
    again: 'Try again',
    close: 'Close',
    plain: 'This firmware is older than v1.19.0.1 and reads [ { | \\ and $ as ordinary characters. These rules would never match:',
    long: 'Longer than 15 characters (sender) or 23 (text). Only dev builds from 31 December 2026 take these, and not on STM32 boards. Other firmware refuses them:',
    copyAll: 'Copy all',
  },
  nl: {
    against: 'Vergeleken met de verbonden radio.',
    againstDefault: 'Vergeleken met de standaardinstellingen (geen radio verbonden).',
    noChange: 'Niets te versturen: de radio heeft deze instellingen al.',
    skipped: 'Niet ondersteund door deze firmware, dus niet verstuurd:',
    skippedLite: 'Niet op dit board (een STM32-build met weinig flash laat deze weg), dus niet verstuurd:',
    dryFirst: 'Eerst dry-run: stuur "filter dryrun on" vóór de rest, zodat het filter alleen drops telt',
    keysTitle: 'Dit verstuurt privékanaalsleutels',
    keysHint: 'Controleer of je de herkomst vertrouwt. De sleutels gaan naar de radio en worden nooit meer getoond.',
    keysAck: 'Ik heb deze sleutels gezien en wil ze versturen',
    send: '{n} opdrachten versturen',
    cancel: 'Annuleren',
    sending: 'Versturen: {i} van {n}…',
    complete: 'Klaar: alle instellingen staan op de radio. Het filter is teruggelezen en vergeleken.',
    incomplete: 'Niet alles staat op de radio. Dit ontbreekt:',
    unknown: 'De radio antwoordde niet na het versturen, dus dit kon niet gecontroleerd worden. Verbind opnieuw om te vergelijken. Niet bevestigd:',
    unknownOk: 'Elke opdracht kreeg antwoord, maar de radio kon daarna niet gelezen worden. Verbind opnieuw om te vergelijken.',
    refused: 'de radio antwoordde "{reply}"',
    silent: 'geen antwoord van de radio',
    held: 'niet verstuurd, omdat een opdracht die hiervoor nodig is mislukte',
    unsent: 'niet verstuurd, omdat de radio niet meer antwoordde',
    ok: 'de radio antwoordde, maar heeft het niet',
    unverified: 'Te lang om terug te lezen, dus alleen aan de antwoorden gecontroleerd: {lists}.',
    dryOn: 'Dry-run staat aan: het filter telt wat het zou tegenhouden, maar blokkeert nog niets. Bekijk de tellers met "filter" en "filter stats sender" en zet dry-run uit als ze kloppen.',
    dryOff: 'Dry-run uitzetten',
    again: 'Opnieuw proberen',
    close: 'Sluiten',
    plain: 'Deze firmware is ouder dan v1.19.0.1 en leest [ { | \\ en $ als gewone tekens. Deze regels zouden nooit iets vinden:',
    long: 'Langer dan 15 tekens (afzender) of 23 (tekst). Alleen dev-builds vanaf 31 december 2026 nemen deze aan, en niet op STM32-boards. Andere firmware weigert ze:',
    copyAll: 'Alles kopiëren',
  },
  de: {
    against: 'Verglichen mit dem verbundenen Funkgerät.',
    againstDefault: 'Verglichen mit den Standardeinstellungen (kein Funkgerät verbunden).',
    noChange: 'Nichts zu senden: das Funkgerät hat diese Einstellungen schon.',
    skipped: 'Von dieser Firmware nicht unterstützt, daher nicht gesendet:',
    skippedLite: 'Nicht auf diesem Board (ein STM32-Build mit wenig Flash lässt diese weg), daher nicht gesendet:',
    dryFirst: 'Zuerst Dry-run: "filter dryrun on" vor dem Rest senden, damit der Filter nur Drops zählt',
    keysTitle: 'Dies sendet private Kanalschlüssel',
    keysHint: 'Prüfe, ob du der Herkunft vertraust. Die Schlüssel gehen an das Funkgerät und werden nie wieder angezeigt.',
    keysAck: 'Ich habe diese Schlüssel gesehen und will sie senden',
    send: '{n} Befehle senden',
    cancel: 'Abbrechen',
    sending: 'Senden: {i} von {n}…',
    complete: 'Fertig: alle Einstellungen sind auf dem Funkgerät. Der Filter wurde zurückgelesen und verglichen.',
    incomplete: 'Nicht alles ist auf dem Funkgerät. Es fehlt:',
    unknown: 'Das Funkgerät hat nach dem Senden nicht geantwortet, daher ließ sich das nicht prüfen. Verbinde erneut, um zu vergleichen. Nicht bestätigt:',
    unknownOk: 'Jeder Befehl wurde beantwortet, aber das Funkgerät ließ sich danach nicht lesen. Verbinde erneut, um zu vergleichen.',
    refused: 'das Funkgerät antwortete "{reply}"',
    silent: 'keine Antwort vom Funkgerät',
    held: 'nicht gesendet, weil ein dafür nötiger Befehl fehlgeschlagen ist',
    unsent: 'nicht gesendet, weil das Funkgerät nicht mehr antwortete',
    ok: 'das Funkgerät hat geantwortet, hat es aber nicht',
    unverified: 'Zu lang zum Zurücklesen, daher nur anhand der Antworten geprüft: {lists}.',
    dryOn: 'Dry-run ist an: der Filter zählt, was er verwerfen würde, blockiert aber noch nichts. Sieh dir die Zähler mit "filter" und "filter stats sender" an und schalte Dry-run aus, wenn sie stimmen.',
    dryOff: 'Dry-run ausschalten',
    again: 'Erneut versuchen',
    close: 'Schließen',
    plain: 'Diese Firmware ist älter als v1.19.0.1 und liest [ { | \\ und $ als gewöhnliche Zeichen. Diese Regeln würden nie etwas finden:',
    long: 'Länger als 15 Zeichen (Absender) oder 23 (Text). Nur Dev-Builds ab 31. Dezember 2026 nehmen diese an, und nicht auf STM32-Boards. Andere Firmware lehnt sie ab:',
    copyAll: 'Alles kopieren',
  },
} as const)

function fill(s: string, vars: Record<string, string | number>) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))
}

interface Props {
  /** The settings the radio should end up with. */
  target: FilterSettings
  radio: ReturnType<typeof useFilterRadio>
  /** Show the send controls (otherwise only the preview). */
  importing: boolean
  /** The target was made from the settings of this radio, not loaded from a file. */
  fromRadio?: boolean
  keys?: { name: string; key: string }[]
  /** Close the send controls, or the report after sending. */
  onCancel?: () => void
}

/** What was sent and what came of it, kept as it was: the preview follows the radio. */
interface Outcome {
  target: FilterSettings
  dry: boolean
  plan: TemplatePlan
  results: SendResult[]
  after: FilterRadio | null
}

function CodeNote({ title, cmds }: { title: string; cmds: string[] }) {
  return (
    <div className="note mt-5">
      <p>{title}</p>
      <ul>{cmds.map(x => <li key={x}><code>{x}</code></li>)}</ul>
    </div>
  )
}

export default function FilterImportPanel({ target, radio, importing, fromRadio = false, keys = [], onCancel }: Props) {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const [dryFirst, setDryFirst] = useState(true)
  const [keysAck, setKeysAck] = useState(false)
  const [progress, setProgress] = useState<{ i: number; n: number } | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  const connected = radio.state === 'connected' && !!radio.radio
  const base = radio.radio?.settings ?? defaultFilterSettings()
  const features = radio.radio?.features ?? ALL_FILTER_FEATURES
  const plan = planSettings(target, base, features, importing && dryFirst, !fromRadio)
  const clipped = skippedText(plan.clipped, lang)

  // Only what is about to be sent: a rule the radio has already needs no warning.
  const sending = (p: string) => plan.send.some(cmd => cmd.startsWith(`filter sender add ${p}`) || cmd.startsWith(`filter text add ${p}`))
  const notes = patternNotes(target, features)
  const plain = notes.plain.filter(sending)
  const long = notes.long.filter(sending)

  async function run() {
    const dry = dryFirst && features.dryrun
    setProgress({ i: 0, n: plan.send.length })
    try {
      const sent = await radio.send(plan.send, i => setProgress({ i, n: plan.send.length }))
      setOutcome({ target, dry, plan, ...sent })
    } finally {
      setProgress(null)
    }
  }

  async function endDryRun(o: Outcome) {
    const cmd = 'filter dryrun off'
    setProgress({ i: 0, n: 1 })
    try {
      const sent = await radio.send([cmd])
      setOutcome({ ...o, target: { ...o.target, dryrun: false }, dry: false, results: [...o.results, ...sent.results], after: sent.after })
    } finally {
      setProgress(null)
    }
  }

  if (outcome && !progress) {
    const { state, problems, unverified } = checkSent({ ...outcome, imported: !fromRadio })
    const left = skippedText(outcome.plan.clipped, lang)
    const why = (r: SendResult) => fill(c[r.status], { reply: r.reply.replace(/^>\s*/, '') })
    const settings = outcome.after?.settings
    return (
      <div className="mt-5">
        {state === 'complete' ? <p role="status"><strong>{c.complete}</strong></p> : (
          <div className="note" role="alert">
            <p><strong>{state === 'incomplete' ? c.incomplete : problems.length > 0 ? c.unknown : c.unknownOk}</strong></p>
            {problems.length > 0 && (
              <ul>{problems.map(r => <li key={r.cmd}><code>{r.cmd}</code> <CopyButton text={r.cmd} />: {why(r)}</li>)}</ul>
            )}
          </div>
        )}
        {unverified.length > 0 && <p className="note mt-5">{c.unverified.replace('{lists}', () => listNamesText(unverified, lang))}</p>}
        {left && <p className="note mt-5">{left}</p>}
        {outcome.plan.skipped.length > 0 && <CodeNote cmds={outcome.plan.skipped} title={features.lite ? c.skippedLite : c.skipped} />}
        {settings?.enabled && settings.dryrun && <p className="note mt-5">{c.dryOn}</p>}
        <div className="row mt-5">
          {settings?.enabled && settings.dryrun && state === 'complete' && (
            <button type="button" className="btn btn-primary" disabled={radio.busy} onClick={() => void endDryRun(outcome)}>{c.dryOff}</button>
          )}
          {state !== 'complete' && <button type="button" className="btn" onClick={() => setOutcome(null)}>{c.again}</button>}
          {onCancel && <button type="button" className="btn" onClick={onCancel}>{c.close}</button>}
        </div>
      </div>
    )
  }

  return (
    <div className="mt-5">
      <p className="field-hint">{connected ? c.against : c.againstDefault}</p>
      {importing && features.dryrun && (
        <label className="check-row">
          <input type="checkbox" checked={dryFirst} onChange={e => setDryFirst(e.target.checked)} />
          {c.dryFirst}
        </label>
      )}
      {plan.send.length === 0 ? !clipped && <p>{c.noChange}</p> : (
        <div className="output-box">
          <div className="output-actions"><CopyButton label={c.copyAll} text={plan.send.join('\n')} /></div>
          {plan.send.map((line, i) => (
            <div key={i} className="cmd-line"><code>{line}</code><CopyButton text={line} /></div>
          ))}
        </div>
      )}
      {clipped && <p className="note mt-5" role="status">{clipped}</p>}
      {plan.skipped.length > 0 && <CodeNote cmds={plan.skipped} title={features.lite ? c.skippedLite : c.skipped} />}
      {plain.length > 0 && <CodeNote cmds={plain} title={c.plain} />}
      {long.length > 0 && <CodeNote cmds={long} title={c.long} />}

      {importing && (
        <div className="mt-5">
          {keys.length > 0 && (
            <div className="note" role="alert">
              <p><strong>{c.keysTitle}</strong></p>
              <ul>{keys.map(k => <li key={k.name}><code>{k.name}</code>: <code>{k.key}</code></li>)}</ul>
              <p>{c.keysHint}</p>
              <label className="check-row">
                <input type="checkbox" checked={keysAck} onChange={e => setKeysAck(e.target.checked)} />
                {c.keysAck}
              </label>
            </div>
          )}
          {progress ? (
            <p role="status">{fill(c.sending, { i: progress.i, n: progress.n })}</p>
          ) : (
            <div className="row">
              <button
                type="button" className="btn btn-primary"
                disabled={!connected || plan.send.length === 0 || (keys.length > 0 && !keysAck) || radio.busy}
                onClick={() => void run()}
              >
                {fill(c.send, { n: plan.send.length })}
              </button>
              {onCancel && <button type="button" className="btn" onClick={onCancel}>{c.cancel}</button>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
