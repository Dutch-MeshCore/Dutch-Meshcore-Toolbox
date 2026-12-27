import { defineCopy, pickCopy } from '../locales'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type * as Leaflet from 'leaflet'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'
import { useToast } from '../hooks/useToast'
import Toast from '../components/ui/Toast'
import { useFilterRadio } from '../hooks/useFilterRadio'
import FilterRadioConnect from '../components/config/FilterRadioConnect'
import FilterImportPanel from '../components/config/FilterImportPanel'
import {
  cloneFilterSettings, defaultFilterSettings, filterPathMax, FILTER_PATH_FIRST_MAX,
} from '../lib/config/filterCommands'
import { serializeFilterTemplate } from '../lib/config/filterTemplates'
import {
  geofencePrefixes, isValidLatLon, MAX_RADIUS_KM, nearest, parseRepeaterList, repeatersInCircle,
  supportsFirstHops, type LatLon, type Repeater,
} from '../lib/geofence'

const copy = defineCopy('geofence', {
  en: {
    lead: 'Draw a circle, see which known repeaters are inside, and block traffic that travelled through them.',
    limitsTitle: 'What this can and cannot do',
    limits1: 'It blocks floods whose path contains one of these repeaters, using "filter path add". It is a nuisance reducer, not a guarantee.',
    limits2: 'The sender writes the path. Anyone can forge or leave out path entries, and traffic from inside the circle that reaches you another way is not blocked.',
    limits3: 'It hits real users: every message relayed by a blocked repeater is dropped, including those of people inside the circle who did nothing wrong. Try it in dry-run first.',
    limits4: 'A prefix of 4 or more hex digits never matches 1-byte path hashes (the default for most nodes): add "filter hash 2" or a 2-digit prefix for those, knowing either drops much more. On 2-byte traffic, every repeater that shares the first 4 digits is blocked too.',
    limits5: 'The list only has repeaters that advertised a position to the public map. Repeaters without one are missing.',
    source: 'Repeater list',
    sourceMap: '{n} repeaters from the public MeshCore map, Benelux, seen in the last {d} days (list of {date}).',
    sourceUpload: '{n} repeaters from {file}.',
    sourceSkipped: '{n} rows were skipped (no key of 8+ hex digits or no position).',
    sourceFail: 'The repeater list could not be loaded. Upload your own below.',
    upload: 'Upload your own list (CSV or JSON: name, pubkey, lat, lon)',
    useMap: 'Use the public map list again',
    circle: 'Circle',
    clickHint: 'Click the map to set the centre, or type it.',
    lat: 'Latitude',
    lon: 'Longitude',
    radius: 'Radius (km, up to {max})',
    inside: 'Repeaters inside the circle',
    none: 'No known repeaters inside the circle.',
    noCentre: 'Set a centre first.',
    colPick: 'Block',
    colName: 'Name',
    colId: 'ID',
    colPrefix: 'Prefix',
    colDist: 'km',
    colWarn: 'Also hits',
    notUnique: 'shares all 8 digits with another repeater',
    alsoTwo: '{n} outside on 2-byte traffic: {names}',
    alsoThree: '{n} outside on 3-byte traffic',
    over: 'The firmware holds {max} path prefixes; {n} repeaters are inside the circle. The {max} nearest are ticked; change the ticks to choose others.',
    keepNearest: 'Tick the {max} nearest',
    keepExisting: 'Keep the radio\'s other blocked prefixes ({n})',
    slots: '{used} of {max} prefixes used.',
    turnOn: 'Also switch the filter on',
    firstHops: 'Match the prefixes against',
    firstHopsAny: 'every hop (the radio\'s whole path list)',
    firstHops1: 'the first hop only',
    firstHopsN: 'the first {n} hops only',
    firstHopsHint: 'The first hops are where a packet entered the mesh. Matching only those drops traffic that starts inside the circle and leaves traffic that just passes through it alone. It applies to the radio\'s whole path list, kept prefixes included.',
    commands: 'Commands',
    download: 'Download as filter template',
    importTitle: 'Import to radio',
    importNeeds: 'Connect a radio to import.',
    tplName: 'Geofence {lat}, {lon}, {r} km',
    tplDesc: 'Blocks floods relayed by {n} repeaters within {r} km of {lat}, {lon}, made with the geofence generator.',
    attribution: 'Repeater positions: the public MeshCore map (map.meshcore.dev), as advertised by their owners.',
    templates: 'Filter templates',
    guide: 'How the filter works',
  },
  nl: {
    lead: 'Teken een cirkel, zie welke bekende repeaters erin staan, en blokkeer verkeer dat via hen liep.',
    limitsTitle: 'Wat dit wel en niet kan',
    limits1: 'Het blokkeert floods waarvan het pad een van deze repeaters bevat, met "filter path add". Het vermindert overlast, maar is geen garantie.',
    limits2: 'De afzender schrijft het pad. Iedereen kan padregels vervalsen of weglaten, en verkeer uit de cirkel dat je via een andere route bereikt, wordt niet geblokkeerd.',
    limits3: 'Het raakt echte gebruikers: elk bericht dat een geblokkeerde repeater doorstuurt, valt weg, ook van mensen in de cirkel die niets verkeerd deden. Probeer het eerst in dry-run.',
    limits4: 'Een prefix van 4 of meer hex-tekens matcht nooit paden met 1-byte hashes (de standaard voor de meeste nodes): voeg daarvoor "filter hash 2" of een prefix van 2 tekens toe, wetende dat beide veel meer weggooien. Bij 2-byte verkeer wordt elke repeater met dezelfde eerste 4 tekens ook geblokkeerd.',
    limits5: 'De lijst bevat alleen repeaters die een positie naar de openbare kaart stuurden. Repeaters zonder positie ontbreken.',
    source: 'Repeaterlijst',
    sourceMap: '{n} repeaters van de openbare MeshCore-kaart, Benelux, gezien in de laatste {d} dagen (lijst van {date}).',
    sourceUpload: '{n} repeaters uit {file}.',
    sourceSkipped: '{n} regels overgeslagen (geen sleutel van 8+ hex-tekens of geen positie).',
    sourceFail: 'De repeaterlijst kon niet worden geladen. Upload hieronder je eigen lijst.',
    upload: 'Je eigen lijst uploaden (CSV of JSON: name, pubkey, lat, lon)',
    useMap: 'Weer de lijst van de openbare kaart gebruiken',
    circle: 'Cirkel',
    clickHint: 'Klik op de kaart om het middelpunt te kiezen, of typ het.',
    lat: 'Breedtegraad',
    lon: 'Lengtegraad',
    radius: 'Straal (km, tot {max})',
    inside: 'Repeaters in de cirkel',
    none: 'Geen bekende repeaters in de cirkel.',
    noCentre: 'Kies eerst een middelpunt.',
    colPick: 'Blokkeren',
    colName: 'Naam',
    colId: 'ID',
    colPrefix: 'Prefix',
    colDist: 'km',
    colWarn: 'Raakt ook',
    notUnique: 'deelt alle 8 tekens met een andere repeater',
    alsoTwo: '{n} buiten de cirkel bij 2-byte verkeer: {names}',
    alsoThree: '{n} buiten de cirkel bij 3-byte verkeer',
    over: 'De firmware houdt {max} pad-prefixen bij; er staan {n} repeaters in de cirkel. De {max} dichtstbijzijnde zijn aangevinkt; verander de vinkjes om andere te kiezen.',
    keepNearest: 'De {max} dichtstbijzijnde aanvinken',
    keepExisting: 'De andere geblokkeerde prefixen van de radio houden ({n})',
    slots: '{used} van {max} prefixen gebruikt.',
    turnOn: 'Het filter ook aanzetten',
    firstHops: 'Prefixen vergelijken met',
    firstHopsAny: 'elke hop (de hele padlijst van de radio)',
    firstHops1: 'alleen de eerste hop',
    firstHopsN: 'alleen de eerste {n} hops',
    firstHopsHint: 'De eerste hops zijn waar een pakket de mesh binnenkwam. Alleen die vergelijken laat verkeer vallen dat in de cirkel begint, en laat verkeer dat er alleen doorheen gaat met rust. Het geldt voor de hele padlijst van de radio, ook de bewaarde prefixen.',
    commands: 'Opdrachten',
    download: 'Downloaden als filtersjabloon',
    importTitle: 'Naar radio importeren',
    importNeeds: 'Verbind een radio om te importeren.',
    tplName: 'Geofence {lat}, {lon}, {r} km',
    tplDesc: 'Blokkeert floods die zijn doorgestuurd door {n} repeaters binnen {r} km van {lat}, {lon}, gemaakt met de geofence-generator.',
    attribution: 'Repeaterposities: de openbare MeshCore-kaart (map.meshcore.dev), zoals hun eigenaars ze adverteren.',
    templates: 'Filtersjablonen',
    guide: 'Hoe het filter werkt',
  },
  de: {
    lead: 'Zeichne einen Kreis, sieh, welche bekannten Repeater darin stehen, und blockiere Verkehr, der über sie lief.',
    limitsTitle: 'Was das kann und was nicht',
    limits1: 'Es blockiert Floods, deren Pfad einen dieser Repeater enthält, mit "filter path add". Es mindert Störungen, ist aber keine Garantie.',
    limits2: 'Der Absender schreibt den Pfad. Jeder kann Pfadeinträge fälschen oder weglassen, und Verkehr aus dem Kreis, der dich auf anderem Weg erreicht, wird nicht blockiert.',
    limits3: 'Es trifft echte Nutzer: jede Nachricht, die ein blockierter Repeater weiterleitet, fällt weg, auch die von Leuten im Kreis, die nichts falsch gemacht haben. Erst im Dry-run testen.',
    limits4: 'Ein Präfix mit 4 oder mehr Hex-Zeichen passt nie auf Pfade mit 1-Byte-Hashes (der Standard der meisten Nodes): dafür "filter hash 2" oder ein 2-stelliges Präfix hinzufügen, wissend, dass beides viel mehr verwirft. Bei 2-Byte-Verkehr wird jeder Repeater mit denselben ersten 4 Zeichen mitblockiert.',
    limits5: 'Die Liste enthält nur Repeater, die der öffentlichen Karte eine Position gemeldet haben. Repeater ohne Position fehlen.',
    source: 'Repeaterliste',
    sourceMap: '{n} Repeater von der öffentlichen MeshCore-Karte, Benelux, in den letzten {d} Tagen gesehen (Liste vom {date}).',
    sourceUpload: '{n} Repeater aus {file}.',
    sourceSkipped: '{n} Zeilen übersprungen (kein Schlüssel mit 8+ Hex-Zeichen oder keine Position).',
    sourceFail: 'Die Repeaterliste konnte nicht geladen werden. Lade unten deine eigene hoch.',
    upload: 'Eigene Liste hochladen (CSV oder JSON: name, pubkey, lat, lon)',
    useMap: 'Wieder die Liste der öffentlichen Karte nutzen',
    circle: 'Kreis',
    clickHint: 'Klicke auf die Karte, um den Mittelpunkt zu setzen, oder tippe ihn ein.',
    lat: 'Breitengrad',
    lon: 'Längengrad',
    radius: 'Radius (km, bis {max})',
    inside: 'Repeater im Kreis',
    none: 'Keine bekannten Repeater im Kreis.',
    noCentre: 'Setze zuerst einen Mittelpunkt.',
    colPick: 'Blockieren',
    colName: 'Name',
    colId: 'ID',
    colPrefix: 'Präfix',
    colDist: 'km',
    colWarn: 'Trifft auch',
    notUnique: 'teilt alle 8 Zeichen mit einem anderen Repeater',
    alsoTwo: '{n} außerhalb bei 2-Byte-Verkehr: {names}',
    alsoThree: '{n} außerhalb bei 3-Byte-Verkehr',
    over: 'Die Firmware hält {max} Pfad-Präfixe; im Kreis stehen {n} Repeater. Die {max} nächsten sind angehakt; ändere die Haken, um andere zu wählen.',
    keepNearest: 'Die {max} nächsten anhaken',
    keepExisting: 'Die anderen blockierten Präfixe des Funkgeräts behalten ({n})',
    slots: '{used} von {max} Präfixen belegt.',
    turnOn: 'Den Filter auch einschalten',
    firstHops: 'Präfixe vergleichen mit',
    firstHopsAny: 'jedem Hop (die ganze Pfadliste des Funkgeräts)',
    firstHops1: 'nur dem ersten Hop',
    firstHopsN: 'nur den ersten {n} Hops',
    firstHopsHint: 'Die ersten Hops sind die Stellen, an denen ein Paket ins Mesh kam. Nur diese zu vergleichen verwirft Verkehr, der im Kreis beginnt, und lässt Verkehr, der nur hindurchläuft, in Ruhe. Es gilt für die ganze Pfadliste des Funkgeräts, behaltene Präfixe eingeschlossen.',
    commands: 'Befehle',
    download: 'Als Filtervorlage herunterladen',
    importTitle: 'Auf Funkgerät importieren',
    importNeeds: 'Verbinde ein Funkgerät zum Importieren.',
    tplName: 'Geofence {lat}, {lon}, {r} km',
    tplDesc: 'Blockiert Floods, die von {n} Repeatern innerhalb von {r} km um {lat}, {lon} weitergeleitet wurden, erstellt mit dem Geofence-Generator.',
    attribution: 'Repeaterpositionen: die öffentliche MeshCore-Karte (map.meshcore.dev), wie ihre Besitzer sie melden.',
    templates: 'Filtervorlagen',
    guide: 'Wie der Filter funktioniert',
  },
} as const)

function fill(s: string, vars: Record<string, string | number>) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))
}

interface Source {
  kind: 'map' | 'upload'
  repeaters: Repeater[]
  file?: string
  generated?: string
  maxAgeDays?: number
  skipped?: number
}

const NL_CENTRE: [number, number] = [52.2, 5.3]

export default function GeofencePage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const { toasts, toast } = useToast()
  const radio = useFilterRadio()

  const [mapSource, setMapSource] = useState<Source | null>(null)
  const [mapFailed, setMapFailed] = useState(false)
  const [upload, setUpload] = useState<Source | null>(null)
  const source = upload ?? mapSource
  const repeaters = useMemo(() => source?.repeaters ?? [], [source])

  const [centre, setCentre] = useState<LatLon | null>(null)
  const [radiusKm, setRadiusKm] = useState(5)
  const [chosen, setChosen] = useState<string[]>([])
  const [keepExisting, setKeepExisting] = useState(true)
  const [turnOn, setTurnOn] = useState(true)
  /** `filter path first`: 0 = every hop. Starts at what the radio has. */
  const [firstHops, setFirstHops] = useState(0)
  const [importing, setImporting] = useState(false)

  useEffect(() => {
    let live = true
    fetch('repeater-map.json')
      .then(r => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then(text => {
        if (!live) return
        const data = JSON.parse(text) as { generated?: string; maxAgeDays?: number }
        const { repeaters: list } = parseRepeaterList(text)
        setMapSource({ kind: 'map', repeaters: list, generated: data.generated, maxAgeDays: data.maxAgeDays })
      })
      .catch(() => { if (live) setMapFailed(true) })
    return () => { live = false }
  }, [])

  const fenced = useMemo(
    () => (centre && isValidLatLon(centre) ? repeatersInCircle(repeaters, centre, radiusKm) : []),
    [repeaters, centre, radiusKm],
  )

  const existing = radio.radio?.settings.paths ?? []
  const fencedPrefixes = new Set(fenced.map(f => f.prefix))
  const kept = keepExisting ? existing.filter(p => !fencedPrefixes.has(p)) : []
  const pathMax = filterPathMax(radio.radio?.features)
  const firstHopsOk = supportsFirstHops(radio.radio?.features)
  const limit = Math.max(0, pathMax - kept.length)
  useEffect(() => { setFirstHops(radio.radio?.settings.pathFirst ?? 0) }, [radio.radio])

  // A new circle or list picks the nearest that fit.
  useEffect(() => { setChosen(nearest(fenced, limit)) }, [fenced, limit])

  const prefixes = geofencePrefixes(fenced, chosen)
  const target = useMemo(() => {
    const t = cloneFilterSettings(radio.radio?.settings ?? defaultFilterSettings())
    t.paths = [...kept, ...prefixes]
    if (firstHopsOk) t.pathFirst = firstHops
    if (turnOn) t.enabled = true
    return t
  }, [radio.radio, kept.join(), prefixes.join(), turnOn, firstHops, firstHopsOk])   // eslint-disable-line react-hooks/exhaustive-deps

  function toggle(id: string) {
    setChosen(ch => (ch.includes(id) ? ch.filter(x => x !== id) : ch.length < limit ? [...ch, id] : ch))
  }

  async function loadUpload(file: File) {
    const { repeaters: list, skipped } = parseRepeaterList(await file.text())
    setUpload({ kind: 'upload', repeaters: list, file: file.name, skipped })
  }

  function download() {
    if (!centre) return
    const vars = { lat: centre.lat.toFixed(4), lon: centre.lon.toFixed(4), r: radiusKm, n: prefixes.length }
    const settings = defaultFilterSettings()
    settings.enabled = true
    settings.paths = [...prefixes]
    if (firstHopsOk) settings.pathFirst = firstHops
    const id = `geofence-${vars.lat}-${vars.lon}-${radiusKm}km`.replace(/\./g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').slice(0, 48)
    const text = serializeFilterTemplate({
      id, name: fill(c.tplName, vars), description: fill(c.tplDesc, vars), author: 'DMC geofence generator',
      minFirmware: 'v1.18.0.1', tags: ['geofence'],
    }, settings)
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${id}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  // ---- map ----------------------------------------------------------------------------
  const mapDiv = useRef<HTMLDivElement>(null)
  const L = useRef<typeof Leaflet | null>(null)
  const map = useRef<Leaflet.Map | null>(null)
  const dots = useRef<Leaflet.LayerGroup | null>(null)
  const ring = useRef<Leaflet.Circle | null>(null)
  const [mapReady, setMapReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    import('leaflet').then(mod => {
      const lf = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet)
      if (cancelled || !mapDiv.current || map.current) return
      L.current = lf
      const m = lf.map(mapDiv.current, { preferCanvas: true }).setView(NL_CENTRE, 7)
      lf.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(m)
      m.on('click', (e: Leaflet.LeafletMouseEvent) => {
        setCentre({ lat: Math.round(e.latlng.lat * 1e5) / 1e5, lon: Math.round(e.latlng.lng * 1e5) / 1e5 })
      })
      dots.current = lf.layerGroup().addTo(m)
      map.current = m
      setMapReady(true)
    }).catch(() => { /* the page still works without the map */ })
    return () => {
      cancelled = true
      map.current?.remove()
      map.current = null
    }
  }, [])

  useEffect(() => {
    const lf = L.current
    const m = map.current
    if (!mapReady || !lf || !m || !dots.current) return
    dots.current.clearLayers()
    const insideIds = new Set(fenced.map(f => f.id))
    const chosenIds = new Set(chosen)
    for (const r of repeaters) {
      const picked = chosenIds.has(r.id)
      const inside = insideIds.has(r.id)
      lf.circleMarker([r.lat, r.lon], {
        radius: picked ? 6 : inside ? 5 : 3,
        color: picked ? '#d33' : inside ? '#e90' : '#789',
        weight: 1,
        fillOpacity: picked || inside ? 0.9 : 0.5,
      }).bindTooltip(`${r.name || r.id} (${r.id})`).addTo(dots.current)
    }
    ring.current?.remove()
    ring.current = centre ? lf.circle([centre.lat, centre.lon], { radius: radiusKm * 1000, color: '#d33', weight: 2, fill: false }).addTo(m) : null
  }, [mapReady, repeaters, fenced, chosen, centre, radiusKm])

  const sourceLine = !source
    ? (mapFailed ? c.sourceFail : '…')
    : source.kind === 'map'
      ? fill(c.sourceMap, { n: source.repeaters.length, d: source.maxAgeDays ?? 60, date: source.generated ?? '?' })
      : fill(c.sourceUpload, { n: source.repeaters.length, file: source.file ?? '' })

  return (
    <>
      <PageLayout>
        <PageHead
          lead={c.lead}
          actions={<>
            <Link className="btn btn-sm" to="/filter-guide">{c.guide} →</Link>
            <Link className="btn btn-sm" to="/filter-templates">{c.templates} →</Link>
          </>}
        />

        <div className="note" role="note">
          <span>⚠</span>
          <div>
            <p><strong>{c.limitsTitle}</strong></p>
            <ul>{[c.limits1, c.limits2, c.limits3, c.limits4, c.limits5].map(x => <li key={x}>{x}</li>)}</ul>
          </div>
        </div>

        <div className="panel">
          <SectionHeading id="source" className="panel-legend">{c.source}</SectionHeading>
          <p>{sourceLine}</p>
          {source?.skipped ? <p className="field-hint">{fill(c.sourceSkipped, { n: source.skipped })}</p> : null}
          <div className="field-group">
            <label htmlFor="geo-upload">{c.upload}</label>
            <input
              id="geo-upload" type="file" accept=".csv,.json,text/csv,application/json"
              onChange={e => { const f = e.target.files?.[0]; if (f) void loadUpload(f); e.target.value = '' }}
            />
          </div>
          {upload && mapSource && <button type="button" className="btn mt-5" onClick={() => setUpload(null)}>{c.useMap}</button>}
          <p className="field-hint">{c.attribution}</p>
        </div>

        <div className="panel">
          <SectionHeading id="circle" className="panel-legend">{c.circle}</SectionHeading>
          <p className="field-hint">{c.clickHint}</p>
          <div ref={mapDiv} className="geofence-map" style={{ height: 420, borderRadius: 8 }} />
          <div className="field-row mt-5">
            <div className="field-group">
              <label htmlFor="geo-lat">{c.lat}</label>
              <input
                id="geo-lat" type="number" step="0.0001" min={-90} max={90} value={centre?.lat ?? ''}
                onChange={e => setCentre({ lat: Number(e.target.value), lon: centre?.lon ?? NL_CENTRE[1] })}
              />
            </div>
            <div className="field-group">
              <label htmlFor="geo-lon">{c.lon}</label>
              <input
                id="geo-lon" type="number" step="0.0001" min={-180} max={180} value={centre?.lon ?? ''}
                onChange={e => setCentre({ lat: centre?.lat ?? NL_CENTRE[0], lon: Number(e.target.value) })}
              />
            </div>
            <div className="field-group">
              <label htmlFor="geo-radius">{fill(c.radius, { max: MAX_RADIUS_KM })}</label>
              <input
                id="geo-radius" type="number" step="0.1" min={0.1} max={MAX_RADIUS_KM} value={radiusKm}
                onChange={e => setRadiusKm(Math.min(MAX_RADIUS_KM, Math.max(0.1, Number(e.target.value) || 0.1)))}
              />
            </div>
          </div>
        </div>

        <FilterRadioConnect radio={radio}>
          {radio.radio && existing.length > 0 && (
            <label className="check-row mt-5">
              <input type="checkbox" checked={keepExisting} onChange={e => setKeepExisting(e.target.checked)} />
              {fill(c.keepExisting, { n: existing.filter(p => !fencedPrefixes.has(p)).length })}
            </label>
          )}
          {firstHopsOk && (
            <div className="field-group mt-5">
              <label htmlFor="geo-first-hops">{c.firstHops}</label>
              <select id="geo-first-hops" value={firstHops} onChange={e => setFirstHops(Number(e.target.value))}>
                <option value={0}>{c.firstHopsAny}</option>
                {Array.from({ length: FILTER_PATH_FIRST_MAX }, (_, i) => i + 1).map(n => (
                  <option key={n} value={n}>{n === 1 ? c.firstHops1 : fill(c.firstHopsN, { n })}</option>
                ))}
              </select>
              <span className="field-hint">{c.firstHopsHint}</span>
            </div>
          )}
        </FilterRadioConnect>

        <SectionHeading id="inside" className="section-title">{c.inside}</SectionHeading>
        {!centre ? <p>{c.noCentre}</p> : fenced.length === 0 ? <p>{c.none}</p> : (
          <>
            {fenced.length > limit && (
              <div className="note" role="status">
                <p>{fill(c.over, { max: limit, n: fenced.length })}</p>
                <button type="button" className="btn" onClick={() => setChosen(nearest(fenced, limit))}>
                  {fill(c.keepNearest, { max: limit })}
                </button>
              </div>
            )}
            <p className="field-hint">{fill(c.slots, { used: kept.length + prefixes.length, max: pathMax })}</p>
            <table className="filter-type-table" aria-label={c.inside}>
              <thead>
                <tr><th>{c.colPick}</th><th>{c.colName}</th><th>{c.colId}</th><th>{c.colPrefix}</th><th>{c.colDist}</th><th>{c.colWarn}</th></tr>
              </thead>
              <tbody>
                {fenced.map(r => (
                  <tr key={r.id}>
                    <td>
                      <input
                        type="checkbox" aria-label={`${c.colPick} ${r.name || r.id}`}
                        checked={chosen.includes(r.id)}
                        disabled={!chosen.includes(r.id) && chosen.length >= limit}
                        onChange={() => toggle(r.id)}
                      />
                    </td>
                    <td>{r.name}</td>
                    <td><code>{r.id}</code></td>
                    <td><code>{r.prefix}</code></td>
                    <td>{r.distanceKm.toFixed(1)}</td>
                    <td className="field-hint">
                      {!r.unique && <div>{c.notUnique}</div>}
                      {r.alsoHits.twoByte.length > 0 && (
                        <div>{fill(c.alsoTwo, {
                          n: r.alsoHits.twoByte.length,
                          names: r.alsoHits.twoByte.slice(0, 3).map(o => o.name || o.id).join(', ') + (r.alsoHits.twoByte.length > 3 ? ', …' : ''),
                        })}</div>
                      )}
                      {r.alsoHits.threeByte.length > 0 && <div>{fill(c.alsoThree, { n: r.alsoHits.threeByte.length })}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {centre && prefixes.length > 0 && (
          <div className="panel mt-6">
            <SectionHeading id="commands" className="panel-legend">{c.commands}</SectionHeading>
            {radio.radio && (
              <label className="check-row">
                <input type="checkbox" checked={turnOn} onChange={e => setTurnOn(e.target.checked)} />
                {c.turnOn}
              </label>
            )}
            <div className="row">
              <button type="button" className="btn" onClick={download}>{c.download}</button>
              <button
                type="button" className="btn btn-primary" disabled={!radio.radio || radio.busy}
                title={radio.radio ? undefined : c.importNeeds} onClick={() => setImporting(true)}
              >
                {c.importTitle}
              </button>
            </div>
            <FilterImportPanel
              key={importing ? 'import' : 'preview'}
              target={target} radio={radio} importing={importing} fromRadio
              onCancel={() => setImporting(false)}
              onSent={msg => { toast(msg, 'ok'); setImporting(false) }}
            />
          </div>
        )}
      </PageLayout>
      <Toast toasts={toasts} />
    </>
  )
}
