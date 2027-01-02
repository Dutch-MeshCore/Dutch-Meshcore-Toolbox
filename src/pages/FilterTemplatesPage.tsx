import { defineCopy, pickCopy } from '../locales'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'
import { useToast } from '../hooks/useToast'
import Toast from '../components/ui/Toast'
import { useFilterRadio } from '../hooks/useFilterRadio'
import FilterImportPanel from '../components/config/FilterImportPanel'
import FilterRadioConnect from '../components/config/FilterRadioConnect'
import { partialExportText } from '../components/config/clippedLists'
import {
  COMPANION_TEMPLATE_DIR, loadPrefabTemplates, serializeFilterTemplate, templateIdFrom,
  firmwareLabel, templateKeys, templateText, type FilterTemplate,
} from '../lib/config/filterTemplates'
import { readFilterFile, type DroppedEntry, type FileError } from '../lib/config/filterFile'
import DroppedNote, { fileErrorText } from '../components/config/DroppedNote'

const copy = defineCopy('filterTemplates', {
  en: {
    lead: 'Ready-made packet filter settings: preview the commands, download them, or send them to your repeater over USB.',
    replaceNote: 'A template sets the whole filter: anything it does not mention goes back to the firmware default. The command preview shows exactly what changes. Those defaults have limits too: most packet types stop at 8 hops and at 5 floods a minute for the whole repeater, adverts at 10 a minute, direct messages at 20, and channel messages at 32 hops and 20 a minute.',
    exportTitle: 'Save this radio\'s filter as a template',
    exportName: 'Name',
    exportDesc: 'Description',
    exportAuthor: 'Author',
    exportFw: 'Minimum firmware',
    exportBtn: 'Download template',
    loadLocal: 'Load a file: a template, or the download of "Share settings"',
    loadErr: 'That file could not be loaded.',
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
    contribute: 'Add your own template to this list',
    guide: 'How the filter works',
    cli: 'Set the filter by hand',
    companions: 'For companions',
    companionsLead: 'For the receive filter of a DMC companion: it hides messages from you. With repeat on, the companion also stops passing on what the malformed, age, path and made-up hops rules catch. On a companion with a web page, open its Settings, Filter Templates, and choose Get templates. On another companion, send the commands from its command console; firmware without a rule answers its command with an error. Templates with pattern signs such as [a-z] or {6,} need a dev build: the stable v1.19.0 accepts such a rule, but it never matches.',
  },
  nl: {
    lead: 'Kant-en-klare pakketfilterinstellingen: bekijk de opdrachten, download ze, of stuur ze via USB naar je repeater.',
    replaceNote: 'Een sjabloon stelt het hele filter in: alles wat het niet noemt, gaat terug naar de standaard van de firmware. Het opdrachtvoorbeeld toont precies wat er verandert. Ook die standaard heeft grenzen: de meeste pakkettypen stoppen na 8 hops en bij 5 floods per minuut voor de hele repeater, advertenties bij 10 per minuut, directe berichten bij 20, en kanaalberichten na 32 hops en bij 20 per minuut.',
    exportTitle: 'Het filter van deze radio als sjabloon bewaren',
    exportName: 'Naam',
    exportDesc: 'Beschrijving',
    exportAuthor: 'Auteur',
    exportFw: 'Minimale firmware',
    exportBtn: 'Sjabloon downloaden',
    loadLocal: 'Een bestand laden: een sjabloon, of de download van "Instellingen delen"',
    loadErr: 'Dat bestand kon niet geladen worden.',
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
    contribute: 'Je eigen sjabloon aan deze lijst toevoegen',
    guide: 'Hoe het filter werkt',
    cli: 'Het filter met de hand instellen',
    companions: 'Voor companions',
    companionsLead: 'Voor het ontvangstfilter van een DMC-companion: het verbergt berichten voor jou. Met repeat aan geeft de companion ook niet meer door wat de regels malformed, age, path en verzonnen hops tegenhouden. Open op een companion met een webpagina de Instellingen, Filtersjablonen, en kies Sjablonen ophalen. Stuur op een andere companion de opdrachten vanuit de opdrachtconsole; firmware zonder een regel antwoordt op die opdracht met een fout. Sjablonen met patroontekens als [a-z] of {6,} hebben een dev-build nodig: de stabiele v1.19.0 neemt zo\'n regel aan, maar die vindt nooit iets.',
  },
  de: {
    lead: 'Fertige Paketfilter-Einstellungen: Befehle ansehen, herunterladen oder per USB an deinen Repeater senden.',
    replaceNote: 'Eine Vorlage setzt den ganzen Filter: alles, was sie nicht nennt, geht auf den Firmware-Standard zurück. Die Befehlsvorschau zeigt genau, was sich ändert. Auch dieser Standard hat Grenzen: Die meisten Pakettypen enden nach 8 Hops und bei 5 Floods pro Minute für den ganzen Repeater, Adverts bei 10 pro Minute, Direktnachrichten bei 20, und Kanalnachrichten nach 32 Hops und bei 20 pro Minute.',
    exportTitle: 'Den Filter dieses Funkgeräts als Vorlage speichern',
    exportName: 'Name',
    exportDesc: 'Beschreibung',
    exportAuthor: 'Autor',
    exportFw: 'Mindest-Firmware',
    exportBtn: 'Vorlage herunterladen',
    loadLocal: 'Eine Datei laden: eine Vorlage oder den Download von "Einstellungen teilen"',
    loadErr: 'Diese Datei konnte nicht geladen werden.',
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
    contribute: 'Deine eigene Vorlage zu dieser Liste hinzufügen',
    guide: 'Wie der Filter funktioniert',
    cli: 'Den Filter von Hand einstellen',
    companions: 'Für Companions',
    companionsLead: 'Für den Empfangsfilter eines DMC-Companions: Er blendet Nachrichten für dich aus. Mit eingeschaltetem Repeat gibt der Companion auch nicht mehr weiter, was die Regeln malformed, age, path und erfundene Hops abfangen. Öffne auf einem Companion mit Webseite die Einstellungen, Filtervorlagen, und wähle Vorlagen holen. Sende auf einem anderen Companion die Befehle aus der Befehlskonsole; Firmware ohne eine Regel antwortet auf diesen Befehl mit einem Fehler. Vorlagen mit Musterzeichen wie [a-z] oder {6,} brauchen einen Dev-Build: Die stabile v1.19.0 nimmt so eine Regel an, aber sie trifft nie.',
  },
} as const)


function downloadText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

/** The commands of a companion template are shown as they are: the connected radio is a repeater. */
const NO_RADIO = { settings: null, state: 'disconnected', radio: null, busy: false } as unknown as ReturnType<typeof useFilterRadio>

function fill(s: string, vars: Record<string, string | number>) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))
}

export default function FilterTemplatesPage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const { toasts, toast } = useToast()
  const radio = useFilterRadio()
  const [prefab, setPrefab] = useState<FilterTemplate[] | null>(null)
  const [prefabErrors, setPrefabErrors] = useState<string[]>([])
  const [companion, setCompanion] = useState<FilterTemplate[]>([])
  const [local, setLocal] = useState<FilterTemplate[]>([])
  const [localError, setLocalError] = useState<FileError | null>(null)
  const [dropped, setDropped] = useState<DroppedEntry[]>([])
  const [shown, setShown] = useState<string | null>(null)
  const [importing, setImporting] = useState<string | null>(null)
  const [exp, setExp] = useState({ name: '', description: '', author: '', fw: 'v1.19.0.1-dev' })

  useEffect(() => {
    let live = true
    loadPrefabTemplates()
      .then(r => { if (live) { setPrefab(r.templates); setPrefabErrors(e => [...e, ...r.errors]) } })
      .catch(err => { if (live) { setPrefab([]); setPrefabErrors([String((err as Error).message)]) } })
    loadPrefabTemplates(undefined, COMPANION_TEMPLATE_DIR)
      .then(r => { if (live) { setCompanion(r.templates); setPrefabErrors(e => [...e, ...r.errors]) } })
      .catch(err => { if (live) setPrefabErrors(e => [...e, String((err as Error).message)]) })
    return () => { live = false }
  }, [])

  const connected = radio.state === 'connected' && !!radio.radio
  const partial = radio.radio ? partialExportText(radio.radio.settings, lang) : ''

  const all = useMemo(() => [
    ...(prefab ?? []).map(t => ({ key: `prefab:${t.id}`, t, local: false })),
    ...local.map(t => ({ key: `local:${t.id}`, t, local: true })),
  ], [prefab, local])

  async function loadFile(file: File) {
    const { template, dropped, error } = readFilterFile(await file.text(), file.name)
    setLocalError(error)
    setDropped(dropped)
    if (!template) { toast(c.loadErr, 'err'); return }
    setLocal(l => [...l.filter(x => x.id !== template.id), template])
    setShown(`local:${template.id}`)
    toast(c.loaded, 'ok')
  }

  function startImport(key: string) {
    setImporting(key)
    setShown(null)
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

        <FilterRadioConnect radio={radio}>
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
                  {partial && <p className="note mt-5" role="note">{partial}</p>}
                  <button type="button" className="btn mt-5" onClick={exportRadio}>{c.exportBtn}</button>
                </div>
              )}
          <div className="field-group mt-6">
            <label htmlFor="tpl-file">{c.loadLocal}</label>
            <input
              id="tpl-file" type="file" accept="application/json,.json"
              onChange={e => { const f = e.target.files?.[0]; if (f) void loadFile(f); e.target.value = '' }}
            />
            {localError && <p className="note" role="alert">{c.loadErr} {fileErrorText(localError, lang)}</p>}
            <DroppedNote dropped={dropped} />
          </div>
        </FilterRadioConnect>

        <SectionHeading id="templates" className="section-title">{c.prefab}</SectionHeading>
        {prefab === null && <p>{c.loading}</p>}
        {prefabErrors.length > 0 && (
          <div className="note" role="alert"><p>{c.loadFail}</p><ul>{prefabErrors.map(x => <li key={x}><code>{x}</code></li>)}</ul></div>
        )}

        {all.map(({ key, t, local: isLocal }) => {
          const keys = templateKeys(t)
          const isImporting = importing === key
          return (
            <div key={key} className="panel" data-template={t.id}>
              <h3 className="panel-legend">{templateText(t.name, lang)}</h3>
              <p className="field-hint">
                {[isLocal && c.local, t.author && fill(c.by, { author: t.author }), t.minFirmware && fill(c.minFw, { fw: firmwareLabel(t, lang) })]
                  .filter(Boolean).join(' · ')}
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
                <FilterImportPanel
                  key={isImporting ? 'import' : 'preview'}
                  target={t.settings} radio={radio} importing={isImporting} keys={keys}
                  onCancel={() => setImporting(null)}
                />
              )}
            </div>
          )
        })}

        {companion.length > 0 && (
          <>
            <SectionHeading id="companions" className="section-title">{c.companions}</SectionHeading>
            <p>{c.companionsLead}</p>
          </>
        )}
        {companion.map(t => {
          const key = `companion:${t.id}`
          return (
            <div key={key} className="panel" data-template={t.id}>
              <h3 className="panel-legend">{templateText(t.name, lang)}</h3>
              <p className="field-hint">{fill(c.by, { author: t.author })} · {fill(c.minFw, { fw: t.minFirmware })}</p>
              <p>{templateText(t.description, lang)}</p>
              <div className="row">
                <button type="button" className="btn" aria-expanded={shown === key} onClick={() => setShown(shown === key ? null : key)}>
                  {shown === key ? c.hide : c.preview}
                </button>
                <button type="button" className="btn" onClick={() => downloadText(`${t.id}.json`, serializeFilterTemplate(t, t.settings))}>
                  {c.download}
                </button>
              </div>
              {shown === key && <FilterImportPanel target={t.settings} radio={NO_RADIO} importing={false} />}
            </div>
          )
        })}

        <p className="mt-6"><Link to="/filter-templates-guide">{c.contribute} →</Link></p>
      </PageLayout>
      <Toast toasts={toasts} />
    </>
  )
}
