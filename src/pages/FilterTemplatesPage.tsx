import { defineCopy, pickCopy } from '../locales'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'
import CopyButton from '../components/page/CopyButton'
import { useToast } from '../hooks/useToast'
import Toast from '../components/ui/Toast'
import { useFilterRadio, isFailedReply } from '../hooks/useFilterRadio'
import { ALL_FILTER_FEATURES, defaultFilterSettings } from '../lib/config/filterCommands'
import {
  loadPrefabTemplates, parseFilterTemplate, planTemplate, serializeFilterTemplate, templateIdFrom,
  templateKeys, templateText, type FilterTemplate,
} from '../lib/config/filterTemplates'

const copy = defineCopy('filterTemplates', {
  en: {
    lead: 'Ready-made packet filter settings: preview the commands, download them, or send them to your repeater over USB.',
    replaceNote: 'A template sets the whole filter: anything it does not mention goes back to the firmware default. The command preview shows exactly what changes.',
    radio: 'Your radio',
    connect: 'Connect over USB',
    disconnect: 'Disconnect',
    connecting: 'Connecting…',
    connected: 'Connected. The filter was read from the radio; previews now show what would change on it.',
    nofilter: 'This radio did not answer the filter command: it needs DMC repeater firmware.',
    noSerial: 'Your browser has no Web Serial. Use Chrome or Edge on a computer to send a template to a radio; you can still preview and download.',
    reread: 'Read again',
    exportTitle: 'Save this radio\'s filter as a template',
    exportName: 'Name',
    exportDesc: 'Description',
    exportAuthor: 'Author',
    exportFw: 'Minimum firmware',
    exportBtn: 'Download template',
    loadLocal: 'Load a template file',
    loadErr: 'That file is not a valid filter template:',
    loaded: 'Template loaded.',
    prefab: 'Templates',
    local: 'Loaded from a file',
    loading: 'Loading templates…',
    loadFail: 'Some templates could not be loaded:',
    by: 'by {author}',
    minFw: 'from {fw}',
    preview: 'Show commands',
    hide: 'Hide commands',
    download: 'Download',
    importBtn: 'Import to radio',
    importNeeds: 'Connect a radio first.',
    against: 'Compared with the connected radio.',
    againstDefault: 'Compared with the default settings (no radio connected).',
    noChange: 'Nothing to send: the radio already has these settings.',
    skipped: 'Not supported by this firmware, so not sent:',
    dryFirst: 'Dry run first: send "filter dryrun on" before the rest, so the filter only counts drops',
    keysTitle: 'This template sends private channel keys',
    keysHint: 'Check that you trust where this file came from. The keys go to the radio and are never shown again.',
    keysAck: 'I have seen these keys and want to send them',
    send: 'Send {n} commands',
    cancel: 'Cancel',
    sending: 'Sending {i} of {n}…',
    sent: 'Template sent. The filter was read back from the radio.',
    failed: 'Some commands failed:',
    copyAll: 'Copy all',
    contribute: 'Add your own template to this list',
    guide: 'How the filter works',
    cli: 'Set the filter by hand',
  },
  nl: {
    lead: 'Kant-en-klare pakketfilterinstellingen: bekijk de opdrachten, download ze, of stuur ze via USB naar je repeater.',
    replaceNote: 'Een sjabloon stelt het hele filter in: alles wat het niet noemt, gaat terug naar de standaard van de firmware. Het opdrachtvoorbeeld toont precies wat er verandert.',
    radio: 'Je radio',
    connect: 'Verbinden via USB',
    disconnect: 'Verbinding verbreken',
    connecting: 'Verbinden…',
    connected: 'Verbonden. Het filter is van de radio gelezen; de voorbeelden tonen nu wat er op de radio zou veranderen.',
    nofilter: 'Deze radio antwoordde niet op de filteropdracht: er is DMC-repeaterfirmware nodig.',
    noSerial: 'Je browser heeft geen Web Serial. Gebruik Chrome of Edge op een computer om een sjabloon naar een radio te sturen; bekijken en downloaden kan wel.',
    reread: 'Opnieuw lezen',
    exportTitle: 'Het filter van deze radio als sjabloon bewaren',
    exportName: 'Naam',
    exportDesc: 'Beschrijving',
    exportAuthor: 'Auteur',
    exportFw: 'Minimale firmware',
    exportBtn: 'Sjabloon downloaden',
    loadLocal: 'Een sjabloonbestand laden',
    loadErr: 'Dat bestand is geen geldig filtersjabloon:',
    loaded: 'Sjabloon geladen.',
    prefab: 'Sjablonen',
    local: 'Uit een bestand geladen',
    loading: 'Sjablonen laden…',
    loadFail: 'Sommige sjablonen konden niet worden geladen:',
    by: 'door {author}',
    minFw: 'vanaf {fw}',
    preview: 'Opdrachten tonen',
    hide: 'Opdrachten verbergen',
    download: 'Downloaden',
    importBtn: 'Naar radio importeren',
    importNeeds: 'Verbind eerst een radio.',
    against: 'Vergeleken met de verbonden radio.',
    againstDefault: 'Vergeleken met de standaardinstellingen (geen radio verbonden).',
    noChange: 'Niets te versturen: de radio heeft deze instellingen al.',
    skipped: 'Niet ondersteund door deze firmware, dus niet verstuurd:',
    dryFirst: 'Eerst dry-run: stuur "filter dryrun on" vóór de rest, zodat het filter alleen drops telt',
    keysTitle: 'Dit sjabloon verstuurt privékanaalsleutels',
    keysHint: 'Controleer of je de herkomst van dit bestand vertrouwt. De sleutels gaan naar de radio en worden nooit meer getoond.',
    keysAck: 'Ik heb deze sleutels gezien en wil ze versturen',
    send: '{n} opdrachten versturen',
    cancel: 'Annuleren',
    sending: 'Versturen: {i} van {n}…',
    sent: 'Sjabloon verstuurd. Het filter is opnieuw van de radio gelezen.',
    failed: 'Sommige opdrachten mislukten:',
    copyAll: 'Alles kopiëren',
    contribute: 'Je eigen sjabloon aan deze lijst toevoegen',
    guide: 'Hoe het filter werkt',
    cli: 'Het filter met de hand instellen',
  },
  de: {
    lead: 'Fertige Paketfilter-Einstellungen: Befehle ansehen, herunterladen oder per USB an deinen Repeater senden.',
    replaceNote: 'Eine Vorlage setzt den ganzen Filter: alles, was sie nicht nennt, geht auf den Firmware-Standard zurück. Die Befehlsvorschau zeigt genau, was sich ändert.',
    radio: 'Dein Funkgerät',
    connect: 'Per USB verbinden',
    disconnect: 'Trennen',
    connecting: 'Verbinden…',
    connected: 'Verbunden. Der Filter wurde vom Funkgerät gelesen; die Vorschauen zeigen jetzt, was sich darauf ändern würde.',
    nofilter: 'Dieses Funkgerät hat nicht auf den Filterbefehl geantwortet: es braucht DMC-Repeater-Firmware.',
    noSerial: 'Dein Browser hat kein Web Serial. Nutze Chrome oder Edge auf einem Computer, um eine Vorlage an ein Funkgerät zu senden; ansehen und herunterladen geht trotzdem.',
    reread: 'Erneut lesen',
    exportTitle: 'Den Filter dieses Funkgeräts als Vorlage speichern',
    exportName: 'Name',
    exportDesc: 'Beschreibung',
    exportAuthor: 'Autor',
    exportFw: 'Mindest-Firmware',
    exportBtn: 'Vorlage herunterladen',
    loadLocal: 'Eine Vorlagendatei laden',
    loadErr: 'Diese Datei ist keine gültige Filtervorlage:',
    loaded: 'Vorlage geladen.',
    prefab: 'Vorlagen',
    local: 'Aus einer Datei geladen',
    loading: 'Vorlagen werden geladen…',
    loadFail: 'Einige Vorlagen konnten nicht geladen werden:',
    by: 'von {author}',
    minFw: 'ab {fw}',
    preview: 'Befehle zeigen',
    hide: 'Befehle ausblenden',
    download: 'Herunterladen',
    importBtn: 'Auf Funkgerät importieren',
    importNeeds: 'Verbinde zuerst ein Funkgerät.',
    against: 'Verglichen mit dem verbundenen Funkgerät.',
    againstDefault: 'Verglichen mit den Standardeinstellungen (kein Funkgerät verbunden).',
    noChange: 'Nichts zu senden: das Funkgerät hat diese Einstellungen schon.',
    skipped: 'Von dieser Firmware nicht unterstützt, daher nicht gesendet:',
    dryFirst: 'Zuerst Dry-run: "filter dryrun on" vor dem Rest senden, damit der Filter nur Drops zählt',
    keysTitle: 'Diese Vorlage sendet private Kanalschlüssel',
    keysHint: 'Prüfe, ob du der Herkunft dieser Datei vertraust. Die Schlüssel gehen an das Funkgerät und werden nie wieder angezeigt.',
    keysAck: 'Ich habe diese Schlüssel gesehen und will sie senden',
    send: '{n} Befehle senden',
    cancel: 'Abbrechen',
    sending: 'Senden: {i} von {n}…',
    sent: 'Vorlage gesendet. Der Filter wurde erneut vom Funkgerät gelesen.',
    failed: 'Einige Befehle sind fehlgeschlagen:',
    copyAll: 'Alles kopieren',
    contribute: 'Deine eigene Vorlage zu dieser Liste hinzufügen',
    guide: 'Wie der Filter funktioniert',
    cli: 'Den Filter von Hand einstellen',
  },
} as const)

type Copy = (typeof copy)[keyof typeof copy]

function downloadText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

function fill(s: string, vars: Record<string, string | number>) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))
}

function CommandList({ cmds, c }: { cmds: string[]; c: Copy }) {
  return (
    <div className="output-box">
      <div className="output-actions"><CopyButton label={c.copyAll} text={cmds.join('\n')} /></div>
      {cmds.map((line, i) => (
        <div key={i} className="cmd-line"><code>{line}</code><CopyButton text={line} /></div>
      ))}
    </div>
  )
}

export default function FilterTemplatesPage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const { toasts, toast } = useToast()
  const radio = useFilterRadio()
  const [prefab, setPrefab] = useState<FilterTemplate[] | null>(null)
  const [prefabErrors, setPrefabErrors] = useState<string[]>([])
  const [local, setLocal] = useState<FilterTemplate[]>([])
  const [localErrors, setLocalErrors] = useState<string[]>([])
  const [shown, setShown] = useState<string | null>(null)
  const [importing, setImporting] = useState<string | null>(null)
  const [dryFirst, setDryFirst] = useState(true)
  const [keysAck, setKeysAck] = useState(false)
  const [progress, setProgress] = useState<{ i: number; n: number } | null>(null)
  const [failures, setFailures] = useState<string[]>([])
  const [exp, setExp] = useState({ name: '', description: '', author: '', fw: 'v1.19.0.1-dev' })

  useEffect(() => {
    let live = true
    loadPrefabTemplates()
      .then(r => { if (live) { setPrefab(r.templates); setPrefabErrors(r.errors) } })
      .catch(err => { if (live) { setPrefab([]); setPrefabErrors([String((err as Error).message)]) } })
    return () => { live = false }
  }, [])

  const base = radio.radio?.settings ?? defaultFilterSettings()
  const features = radio.radio?.features ?? ALL_FILTER_FEATURES
  const connected = radio.state === 'connected' && !!radio.radio

  const all = useMemo(() => [
    ...(prefab ?? []).map(t => ({ key: `prefab:${t.id}`, t, local: false })),
    ...local.map(t => ({ key: `local:${t.id}`, t, local: true })),
  ], [prefab, local])

  async function loadFile(file: File) {
    const { template, errors } = parseFilterTemplate(await file.text())
    if (!template) { setLocalErrors(errors); toast(c.loadErr, 'err'); return }
    setLocalErrors([])
    setLocal(l => [...l.filter(x => x.id !== template.id), template])
    setShown(`local:${template.id}`)
    toast(c.loaded, 'ok')
  }

  function startImport(key: string) {
    setImporting(key)
    setKeysAck(false)
    setFailures([])
    setShown(null)
  }

  async function runImport(t: FilterTemplate) {
    const plan = planTemplate(t, base, features, dryFirst)
    setProgress({ i: 0, n: plan.send.length })
    try {
      const replies = await radio.send(plan.send, i => setProgress({ i, n: plan.send.length }))
      const bad = plan.send
        .map((cmd, i) => ({ cmd, reply: (replies[i] ?? '').trim() }))
        .filter(r => isFailedReply(r.reply))
        .map(r => `${r.cmd}: ${r.reply}`)
      setFailures(bad)
      if (bad.length === 0) { toast(c.sent, 'ok'); setImporting(null) }
    } catch (err) {
      setFailures([String((err as Error).message)])
    } finally {
      setProgress(null)
    }
  }

  function exportRadio() {
    if (!radio.radio) return
    const name = exp.name.trim() || 'My filter'
    const id = templateIdFrom(name)
    downloadText(`${id}.json`, serializeFilterTemplate({
      id, name, description: exp.description.trim() || name, author: exp.author.trim() || 'unknown',
      minFirmware: /^v\d/.test(exp.fw.trim()) ? exp.fw.trim() : 'v1.19.0.1-dev', tags: [],
    }, radio.radio.settings))
  }

  return (
    <>
      <PageLayout>
        <PageHead
          lead={c.lead}
          actions={<>
            <Link className="btn btn-sm" to="/filter-guide">{c.guide} →</Link>
            <Link className="btn btn-sm" to="/filter-cli">{c.cli} →</Link>
          </>}
        />

        <div className="note privacy-box"><span>ℹ</span><p>{c.replaceNote}</p></div>

        <div className="panel">
          <SectionHeading id="radio" className="panel-legend">{c.radio}</SectionHeading>
          {!radio.supported ? (
            <p className="field-hint">{c.noSerial}</p>
          ) : radio.state === 'disconnected' ? (
            <button type="button" className="btn" onClick={radio.connect}>{c.connect}</button>
          ) : radio.state === 'connecting' ? (
            <p>{c.connecting}</p>
          ) : (
            <>
              <p>{radio.state === 'nofilter' ? c.nofilter : c.connected}</p>
              <div className="row">
                <button type="button" className="btn" onClick={() => radio.read()} disabled={radio.busy}>{c.reread}</button>
                <button type="button" className="btn" onClick={radio.disconnect} disabled={radio.busy}>{c.disconnect}</button>
              </div>
              {connected && (
                <div className="mt-6">
                  <h3>{c.exportTitle}</h3>
                  <div className="field-row">
                    <div className="field-group">
                      <label htmlFor="tpl-name">{c.exportName}</label>
                      <input id="tpl-name" value={exp.name} maxLength={80} onChange={e => setExp({ ...exp, name: e.target.value })} />
                    </div>
                    <div className="field-group">
                      <label htmlFor="tpl-author">{c.exportAuthor}</label>
                      <input id="tpl-author" value={exp.author} maxLength={80} onChange={e => setExp({ ...exp, author: e.target.value })} />
                    </div>
                    <div className="field-group">
                      <label htmlFor="tpl-fw">{c.exportFw}</label>
                      <input id="tpl-fw" value={exp.fw} maxLength={32} onChange={e => setExp({ ...exp, fw: e.target.value })} />
                    </div>
                  </div>
                  <div className="field-group">
                    <label htmlFor="tpl-desc">{c.exportDesc}</label>
                    <input id="tpl-desc" value={exp.description} maxLength={400} onChange={e => setExp({ ...exp, description: e.target.value })} />
                  </div>
                  <button type="button" className="btn mt-5" onClick={exportRadio}>{c.exportBtn}</button>
                </div>
              )}
            </>
          )}
          <div className="field-group mt-6">
            <label htmlFor="tpl-file">{c.loadLocal}</label>
            <input
              id="tpl-file" type="file" accept="application/json,.json"
              onChange={e => { const f = e.target.files?.[0]; if (f) void loadFile(f); e.target.value = '' }}
            />
            {localErrors.length > 0 && (
              <div className="note" role="alert"><p>{c.loadErr}</p><ul>{localErrors.map(x => <li key={x}><code>{x}</code></li>)}</ul></div>
            )}
          </div>
        </div>

        <SectionHeading id="templates" className="section-title">{c.prefab}</SectionHeading>
        {prefab === null && <p>{c.loading}</p>}
        {prefabErrors.length > 0 && (
          <div className="note" role="alert"><p>{c.loadFail}</p><ul>{prefabErrors.map(x => <li key={x}><code>{x}</code></li>)}</ul></div>
        )}

        {all.map(({ key, t, local: isLocal }) => {
          const plan = planTemplate(t, base, features, importing === key && dryFirst)
          const keys = templateKeys(t)
          const isImporting = importing === key
          return (
            <div key={key} className="panel" data-template={t.id}>
              <h3 className="panel-legend">{templateText(t.name, lang)}</h3>
              <p className="field-hint">
                {isLocal && <>{c.local} · </>}
                {fill(c.by, { author: t.author })} · {fill(c.minFw, { fw: t.minFirmware })}
                {t.tags.length > 0 && <> · {t.tags.map(tag => <code key={tag} className="ml-5">{tag}</code>)}</>}
              </p>
              <p>{templateText(t.description, lang)}</p>
              <div className="row">
                <button type="button" className="btn" aria-expanded={shown === key} onClick={() => setShown(shown === key ? null : key)}>
                  {shown === key ? c.hide : c.preview}
                </button>
                <button type="button" className="btn" onClick={() => downloadText(`${t.id}.json`, serializeFilterTemplate(t, t.settings, true))}>
                  {c.download}
                </button>
                <button
                  type="button" className="btn btn-primary" disabled={!connected || radio.busy}
                  title={connected ? undefined : c.importNeeds} onClick={() => startImport(key)}
                >
                  {c.importBtn}
                </button>
              </div>

              {(shown === key || isImporting) && (
                <div className="mt-5">
                  <p className="field-hint">{connected ? c.against : c.againstDefault}</p>
                  {isImporting && features.dryrun && (
                    <label className="check-row">
                      <input type="checkbox" checked={dryFirst} onChange={e => setDryFirst(e.target.checked)} />
                      {c.dryFirst}
                    </label>
                  )}
                  {plan.send.length === 0 ? <p>{c.noChange}</p> : <CommandList cmds={plan.send} c={c} />}
                  {plan.skipped.length > 0 && (
                    <div className="note mt-5">
                      <p>{c.skipped}</p>
                      <ul>{plan.skipped.map(x => <li key={x}><code>{x}</code></li>)}</ul>
                    </div>
                  )}
                </div>
              )}

              {isImporting && (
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
                        disabled={plan.send.length === 0 || (keys.length > 0 && !keysAck) || radio.busy}
                        onClick={() => void runImport(t)}
                      >
                        {fill(c.send, { n: plan.send.length })}
                      </button>
                      <button type="button" className="btn" onClick={() => setImporting(null)}>{c.cancel}</button>
                    </div>
                  )}
                  {failures.length > 0 && (
                    <div className="note" role="alert"><p>{c.failed}</p><ul>{failures.map(x => <li key={x}><code>{x}</code></li>)}</ul></div>
                  )}
                </div>
              )}
            </div>
          )
        })}

        <p className="mt-6"><Link to="/filter-templates-guide">{c.contribute} →</Link></p>
      </PageLayout>
      <Toast toasts={toasts} />
    </>
  )
}
