import { useState } from 'react'
import { defineCopy, pickCopy } from '../../locales'
import { useLang } from '../../hooks/useLang'
import {
  type Radio2Settings, type Radio2Status, type Radio2Stats, type Radio2Cross, type Radio2Dir,
  RADIO2_LIMITS, RADIO2_CROSS, RADIO2_DIR, RADIO2_BW_OPTIONS,
  validateRadio2, parseRadio2Status, parseRadio2Stats,
} from '../../lib/config/radio2Commands'

interface Props {
  value: Radio2Settings
  onChange: (next: Radio2Settings) => void
  onSendCommand: (cmd: string) => Promise<string>
}

const copy = defineCopy('radio2Form', {
  en: {
    enable: 'Visit the second preset (radio2)',
    cost: 'While on the second preset the repeater cannot hear its home preset, so direct messages routed through it are lost during a window. Do not use it on a backbone hop.',
    preset: 'Second preset',
    freq: 'Frequency (MHz)',
    bw: 'Bandwidth (kHz)',
    sf: 'Spreading factor',
    cr: 'Coding rate',
    schedule: 'Schedule',
    period: 'Period (10-3600 s)',
    window: 'Window (500-60000 ms)',
    wait: 'Wait for quiet (0-30000 ms)',
    ttl: 'Packet TTL (0-7200 s, 0 = 2 periods)',
    ttlHint: 'The node reports the effective TTL, so 0 shows as two periods.',
    tx: 'Transmit on the second preset (off = listen only)',
    cross: 'What may cross',
    crossNames: { none: 'Nothing', adverts: 'Adverts', channels: 'Group channels', all: 'Adverts and group channels' },
    dir: 'Direction',
    dirNames: { in: 'Second preset to home', out: 'Home to second preset', both: 'Both ways' },
    errParams: 'The second preset is out of range (150-2500 MHz, 7-500 kHz, SF 5-12, CR 5-8). Not saved until fixed.',
    errPeriod: 'Period must be 10 to 3600 seconds. Not saved until fixed.',
    errWindow: 'Window must be 500 to 60000 ms. Not saved until fixed.',
    errWait: 'Wait must be 0 to 30000 ms. Not saved until fixed.',
    errTtl: 'TTL must be 0 to 7200 seconds. Not saved until fixed.',
    errNoParams: 'Set the second preset before switching radio2 on.',
    status: 'Read status',
    stats: 'Read statistics',
    states: { off: 'off', home: 'on the home preset', waiting: 'waiting for home to go quiet', alt: 'on the second preset' },
    next: 'next window in {n} s',
    queue: 'queue {n}/{m}',
    windows: 'windows {run} run, {skip} skipped, {cut} cut',
    drops: 'dropped {full} full, {exp} expired, {listen} listen-only, {pool} no buffer',
    warn: 'window shorter than twice the longest packet ({n} ms)',
    statsLine: 'home rx {rh} tx {th} ({ah} s air), second rx {ra} tx {ta} ({aa} s air), crossed in {ci} out {co}',
  },
  nl: {
    enable: 'Tweede preset bezoeken (radio2)',
    cost: 'Op de tweede preset hoort de repeater zijn thuispreset niet, dus directe berichten via hem gaan tijdens een venster verloren. Niet gebruiken op een backbone-hop.',
    preset: 'Tweede preset',
    freq: 'Frequentie (MHz)',
    bw: 'Bandbreedte (kHz)',
    sf: 'Spreading factor',
    cr: 'Coding rate',
    schedule: 'Schema',
    period: 'Periode (10-3600 s)',
    window: 'Venster (500-60000 ms)',
    wait: 'Wachten op stilte (0-30000 ms)',
    ttl: 'Pakket-TTL (0-7200 s, 0 = 2 periodes)',
    ttlHint: 'De node meldt de effectieve TTL, dus 0 verschijnt als twee periodes.',
    tx: 'Zenden op de tweede preset (uit = alleen luisteren)',
    cross: 'Wat mag oversteken',
    crossNames: { none: 'Niets', adverts: 'Adverts', channels: 'Groepskanalen', all: 'Adverts en groepskanalen' },
    dir: 'Richting',
    dirNames: { in: 'Tweede preset naar thuis', out: 'Thuis naar tweede preset', both: 'Beide kanten' },
    errParams: 'De tweede preset valt buiten bereik (150-2500 MHz, 7-500 kHz, SF 5-12, CR 5-8). Wordt niet opgeslagen tot dit klopt.',
    errPeriod: 'Periode moet 10 tot 3600 seconden zijn. Wordt niet opgeslagen tot dit klopt.',
    errWindow: 'Venster moet 500 tot 60000 ms zijn. Wordt niet opgeslagen tot dit klopt.',
    errWait: 'Wachten moet 0 tot 30000 ms zijn. Wordt niet opgeslagen tot dit klopt.',
    errTtl: 'TTL moet 0 tot 7200 seconden zijn. Wordt niet opgeslagen tot dit klopt.',
    errNoParams: 'Stel eerst de tweede preset in voordat je radio2 aanzet.',
    status: 'Status lezen',
    stats: 'Statistieken lezen',
    states: { off: 'uit', home: 'op de thuispreset', waiting: 'wacht tot thuis stil is', alt: 'op de tweede preset' },
    next: 'volgend venster over {n} s',
    queue: 'wachtrij {n}/{m}',
    windows: 'vensters {run} gedaan, {skip} overgeslagen, {cut} afgebroken',
    drops: 'weggegooid {full} vol, {exp} verlopen, {listen} alleen-luisteren, {pool} geen buffer',
    warn: 'venster korter dan twee keer het langste pakket ({n} ms)',
    statsLine: 'thuis rx {rh} tx {th} ({ah} s zendtijd), tweede rx {ra} tx {ta} ({aa} s zendtijd), overgestoken in {ci} uit {co}',
  },
  de: {
    enable: 'Zweites Preset besuchen (radio2)',
    cost: 'Auf dem zweiten Preset hört der Repeater sein Heimpreset nicht, Direktnachrichten über ihn gehen während eines Fensters verloren. Nicht auf einem Backbone-Hop verwenden.',
    preset: 'Zweites Preset',
    freq: 'Frequenz (MHz)',
    bw: 'Bandbreite (kHz)',
    sf: 'Spreading Factor',
    cr: 'Coding Rate',
    schedule: 'Zeitplan',
    period: 'Periode (10-3600 s)',
    window: 'Fenster (500-60000 ms)',
    wait: 'Auf Ruhe warten (0-30000 ms)',
    ttl: 'Paket-TTL (0-7200 s, 0 = 2 Perioden)',
    ttlHint: 'Der Node meldet die wirksame TTL, 0 erscheint daher als zwei Perioden.',
    tx: 'Auf dem zweiten Preset senden (aus = nur hören)',
    cross: 'Was übergehen darf',
    crossNames: { none: 'Nichts', adverts: 'Adverts', channels: 'Gruppenkanäle', all: 'Adverts und Gruppenkanäle' },
    dir: 'Richtung',
    dirNames: { in: 'Zweites Preset nach Hause', out: 'Heim zum zweiten Preset', both: 'Beide Richtungen' },
    errParams: 'Das zweite Preset liegt außerhalb des Bereichs (150-2500 MHz, 7-500 kHz, SF 5-12, CR 5-8). Wird erst gespeichert, wenn das stimmt.',
    errPeriod: 'Periode muss 10 bis 3600 Sekunden sein. Wird erst gespeichert, wenn das stimmt.',
    errWindow: 'Fenster muss 500 bis 60000 ms sein. Wird erst gespeichert, wenn das stimmt.',
    errWait: 'Warten muss 0 bis 30000 ms sein. Wird erst gespeichert, wenn das stimmt.',
    errTtl: 'TTL muss 0 bis 7200 Sekunden sein. Wird erst gespeichert, wenn das stimmt.',
    errNoParams: 'Erst das zweite Preset setzen, dann radio2 einschalten.',
    status: 'Status lesen',
    stats: 'Statistik lesen',
    states: { off: 'aus', home: 'auf dem Heimpreset', waiting: 'wartet auf Ruhe daheim', alt: 'auf dem zweiten Preset' },
    next: 'nächstes Fenster in {n} s',
    queue: 'Warteschlange {n}/{m}',
    windows: 'Fenster {run} gelaufen, {skip} übersprungen, {cut} abgebrochen',
    drops: 'verworfen {full} voll, {exp} abgelaufen, {listen} nur hören, {pool} kein Puffer',
    warn: 'Fenster kürzer als zweimal das längste Paket ({n} ms)',
    statsLine: 'Heim rx {rh} tx {th} ({ah} s Sendezeit), zweites rx {ra} tx {ta} ({aa} s Sendezeit), übergegangen rein {ci} raus {co}',
  },
})

type Copy = (typeof copy)[keyof typeof copy]

const fill = (tpl: string, v: Record<string, number | null>) =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => (v[k] === null || v[k] === undefined ? '?' : String(v[k])))

export function radio2StatusText(s: Radio2Status, c: Copy): string {
  const parts = [(c.states as Record<string, string>)[s.state] ?? s.state]
  if (s.nextSecs !== null) parts.push(fill(c.next, { n: s.nextSecs }))
  if (s.queue !== null) parts.push(fill(c.queue, { n: s.queue, m: s.queueMax }))
  if (s.windowsRun !== null) parts.push(fill(c.windows, { run: s.windowsRun, skip: s.windowsSkipped, cut: s.windowsCut }))
  if (s.dropFull !== null) parts.push(fill(c.drops, { full: s.dropFull, exp: s.dropExpired, listen: s.dropListen, pool: s.dropPool }))
  if (s.warnMaxPktMs !== null) parts.push(`WARN: ${fill(c.warn, { n: s.warnMaxPktMs })}`)
  return parts.join(', ')
}

export function radio2StatsText(s: Radio2Stats, c: Copy): string {
  return fill(c.statsLine, {
    rh: s.rxHome, th: s.txHome, ah: s.airHomeSecs, ra: s.rxAlt, ta: s.txAlt, aa: s.airAltSecs, ci: s.crossIn, co: s.crossOut,
  })
}

const toNum = (v: string) => (v === '' ? NaN : Number(v))
const shown = (n: number) => (Number.isNaN(n) ? '' : n)

// DMC repeater second preset (radio2), gated on device.radio2 by the parent.
export default function Radio2Form({ value, onChange, onSendCommand }: Props) {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const [status, setStatus] = useState<string | undefined>(undefined)
  const [stats, setStats] = useState<string | undefined>(undefined)
  const patch = (p: Partial<Radio2Settings>) => onChange({ ...value, ...p })
  const error = validateRadio2(value)
  const errors: Record<string, string> = {
    params: c.errParams, period: c.errPeriod, window: c.errWindow, wait: c.errWait, ttl: c.errTtl, no_params: c.errNoParams,
  }
  const errorText = error ? errors[error] : ''
  const L = RADIO2_LIMITS
  const bwOptions = RADIO2_BW_OPTIONS.includes(value.bw) || !value.bw ? RADIO2_BW_OPTIONS : [...RADIO2_BW_OPTIONS, value.bw]

  const numField = (id: string, label: string, key: keyof Radio2Settings, r: { min: number; max: number }, step = 1) => (
    <div className="field-group">
      <label htmlFor={id}>{label}</label>
      <input
        id={id} type="number" min={r.min} max={r.max} step={step}
        value={shown(value[key] as number)}
        onChange={e => patch({ [key]: toNum(e.target.value) } as Partial<Radio2Settings>)}
      />
    </div>
  )

  return (
    <div>
      <label className="check-row">
        <input type="checkbox" checked={value.enabled} onChange={e => patch({ enabled: e.target.checked })} />
        {c.enable}
      </label>
      <p className="field-hint">{c.cost}</p>

      <h4 className="mt-5">{c.preset}</h4>
      <div className="field-row">
        {numField('radio2-freq', c.freq, 'freq', L.freq, 0.001)}
        <div className="field-group">
          <label htmlFor="radio2-bw">{c.bw}</label>
          <select id="radio2-bw" value={value.bw ? String(value.bw) : ''} onChange={e => patch({ bw: toNum(e.target.value) || 0 })}>
            {!value.bw && <option value="">-</option>}
            {bwOptions.map(b => <option key={b} value={String(b)}>{b}</option>)}
          </select>
        </div>
        {numField('radio2-sf', c.sf, 'sf', L.sf)}
        {numField('radio2-cr', c.cr, 'cr', L.cr)}
      </div>

      <h4 className="mt-5">{c.schedule}</h4>
      <div className="field-row">
        {numField('radio2-period', c.period, 'period', L.period)}
        {numField('radio2-window', c.window, 'window', L.window, 100)}
        {numField('radio2-wait', c.wait, 'wait', L.wait, 100)}
        {numField('radio2-ttl', c.ttl, 'ttl', L.ttl)}
      </div>
      <p className="field-hint">{c.ttlHint}</p>

      <label className="check-row">
        <input type="checkbox" checked={value.tx} onChange={e => patch({ tx: e.target.checked })} />
        {c.tx}
      </label>
      <div className="field-row">
        <div className="field-group">
          <label htmlFor="radio2-cross">{c.cross}</label>
          <select id="radio2-cross" value={value.cross} onChange={e => patch({ cross: e.target.value as Radio2Cross })}>
            {RADIO2_CROSS.map(x => <option key={x} value={x}>{(c.crossNames as Record<string, string>)[x]}</option>)}
          </select>
        </div>
        <div className="field-group">
          <label htmlFor="radio2-dir">{c.dir}</label>
          <select id="radio2-dir" value={value.dir} onChange={e => patch({ dir: e.target.value as Radio2Dir })}>
            {RADIO2_DIR.map(x => <option key={x} value={x}>{(c.dirNames as Record<string, string>)[x]}</option>)}
          </select>
        </div>
      </div>

      {errorText && <p className="field-error" role="alert">{errorText}</p>}

      <div className="mt-5">
        <button
          className="btn" type="button"
          onClick={async () => {
            const s = parseRadio2Status(await onSendCommand('radio2 status'))
            setStatus(s ? radio2StatusText(s, c) : '-')
          }}
        >
          {c.status}
        </button>
        {status !== undefined && <span className="ml-5" data-testid="radio2-status">{status}</span>}
      </div>
      <div className="mt-5">
        <button
          className="btn" type="button"
          onClick={async () => {
            const s = parseRadio2Stats(await onSendCommand('radio2 stats'))
            setStats(s ? radio2StatsText(s, c) : '-')
          }}
        >
          {c.stats}
        </button>
        {stats !== undefined && <span className="ml-5" data-testid="radio2-stats">{stats}</span>}
      </div>
    </div>
  )
}
