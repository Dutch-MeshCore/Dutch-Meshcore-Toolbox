// The command preview and the "import to radio" flow shared by the filter templates
// page and the geofence generator: commands against the connected radio, the ones its
// firmware lacks listed and skipped, an optional dry run first, private channel keys
// shown and confirmed before anything is sent.
import { defineCopy, pickCopy } from '../../locales'
import { useState } from 'react'
import { useLang } from '../../hooks/useLang'
import CopyButton from '../page/CopyButton'
import { isFailedReply, type useFilterRadio } from '../../hooks/useFilterRadio'
import { ALL_FILTER_FEATURES, defaultFilterSettings, type FilterSettings } from '../../lib/config/filterCommands'
import { planSettings } from '../../lib/config/filterTemplates'
import { skippedText } from './clippedLists'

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
    sent: 'Sent. The filter was read back from the radio.',
    failed: 'Some commands failed:',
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
    sent: 'Verstuurd. Het filter is opnieuw van de radio gelezen.',
    failed: 'Sommige opdrachten mislukten:',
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
    sent: 'Gesendet. Der Filter wurde erneut vom Funkgerät gelesen.',
    failed: 'Einige Befehle sind fehlgeschlagen:',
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
  onCancel?: () => void
  onSent?: (message: string) => void
}

export default function FilterImportPanel({ target, radio, importing, fromRadio = false, keys = [], onCancel, onSent }: Props) {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const [dryFirst, setDryFirst] = useState(true)
  const [keysAck, setKeysAck] = useState(false)
  const [progress, setProgress] = useState<{ i: number; n: number } | null>(null)
  const [failures, setFailures] = useState<string[]>([])

  const connected = radio.state === 'connected' && !!radio.radio
  const base = radio.radio?.settings ?? defaultFilterSettings()
  const features = radio.radio?.features ?? ALL_FILTER_FEATURES
  const plan = planSettings(target, base, features, importing && dryFirst, !fromRadio)
  const clipped = skippedText(plan.clipped, lang)

  async function run() {
    setFailures([])
    setProgress({ i: 0, n: plan.send.length })
    try {
      const replies = await radio.send(plan.send, i => setProgress({ i, n: plan.send.length }))
      const bad = plan.send
        .map((cmd, i) => ({ cmd, reply: (replies[i] ?? '').trim() }))
        .filter(r => isFailedReply(r.reply))
        .map(r => `${r.cmd}: ${r.reply}`)
      setFailures(bad)
      if (bad.length === 0) onSent?.(c.sent)
    } catch (err) {
      setFailures([String((err as Error).message)])
    } finally {
      setProgress(null)
    }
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
      {plan.skipped.length > 0 && (
        <div className="note mt-5">
          <p>{features.lite ? c.skippedLite : c.skipped}</p>
          <ul>{plan.skipped.map(x => <li key={x}><code>{x}</code></li>)}</ul>
        </div>
      )}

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
          {failures.length > 0 && (
            <div className="note" role="alert"><p>{c.failed}</p><ul>{failures.map(x => <li key={x}><code>{x}</code></li>)}</ul></div>
          )}
        </div>
      )}
    </div>
  )
}
