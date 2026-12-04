import { useState } from 'react'
import { defineCopy, pickCopy } from '../../locales'
import { useLang } from '../../hooks/useLang'
import {
  type MeshClockSettings, type MeshClockStatus,
  MESH_CLOCK_QUORUM, MESH_CLOCK_WINDOW, MESH_CLOCK_TIMEOUT,
  validateMeshClock, parseMeshClockStatus,
} from '../../lib/config/meshClockCommands'

interface Props {
  value: MeshClockSettings
  onChange: (next: MeshClockSettings) => void
  onSendCommand: (cmd: string) => Promise<string>
}

const copy = defineCopy('meshClockForm', {
  en: {
    enable: 'Set the clock from signed adverts (mesh clock sync)',
    quorum: 'Quorum (3-16 nodes)',
    window: 'Window (10-3600 s)',
    timeout: 'Sample timeout (10-1440 min)',
    unknown: 'The node only reports these values while sync is running, so the defaults are shown. Saving with sync on sends all three.',
    errQuorum: 'Quorum must be 3 to 16. Not saved until fixed.',
    errWindow: 'Window must be 10 to 3600 seconds. Not saved until fixed.',
    errTimeout: 'Timeout must be 10 to 1440 minutes. Not saved until fixed.',
    status: 'Read live status',
    off: 'off',
    waiting: 'waiting for a quorum',
    synced: 'synced',
    standby: 'standby',
    sources: 'sources {n}/{q}',
    last: 'last sync {t}',
    never: 'never synced',
    now: 'node clock {t} UTC',
    reasons: {
      'clock already set': 'clock was already set',
      'set by admin': 'set by an admin',
      GPS: 'set by GPS',
      NTP: 'set by NTP',
      'set elsewhere': 'set elsewhere',
    },
  },
  nl: {
    enable: 'Klok gelijkzetten met ondertekende adverts (mesh-kloksync)',
    quorum: 'Quorum (3-16 nodes)',
    window: 'Venster (10-3600 s)',
    timeout: 'Verlooptijd meting (10-1440 min)',
    unknown: 'De node meldt deze waarden alleen terwijl sync loopt, dus de standaardwaarden staan hier. Opslaan met sync aan stuurt alle drie.',
    errQuorum: 'Quorum moet 3 tot 16 zijn. Wordt niet opgeslagen tot dit klopt.',
    errWindow: 'Venster moet 10 tot 3600 seconden zijn. Wordt niet opgeslagen tot dit klopt.',
    errTimeout: 'Verlooptijd moet 10 tot 1440 minuten zijn. Wordt niet opgeslagen tot dit klopt.',
    status: 'Live status lezen',
    off: 'uit',
    waiting: 'wacht op een quorum',
    synced: 'gelijkgezet',
    standby: 'stand-by',
    sources: 'bronnen {n}/{q}',
    last: 'laatst gelijkgezet {t}',
    never: 'nog nooit gelijkgezet',
    now: 'klok van de node {t} UTC',
    reasons: {
      'clock already set': 'klok stond al goed',
      'set by admin': 'gezet door een beheerder',
      GPS: 'gezet door GPS',
      NTP: 'gezet door NTP',
      'set elsewhere': 'elders gezet',
    },
  },
  de: {
    enable: 'Uhr aus signierten Adverts stellen (Mesh-Uhrsync)',
    quorum: 'Quorum (3-16 Nodes)',
    window: 'Fenster (10-3600 s)',
    timeout: 'Verfall einer Messung (10-1440 min)',
    unknown: 'Der Node meldet diese Werte nur, solange der Sync läuft, daher stehen hier die Standardwerte. Speichern mit Sync an sendet alle drei.',
    errQuorum: 'Quorum muss 3 bis 16 sein. Wird erst gespeichert, wenn das stimmt.',
    errWindow: 'Fenster muss 10 bis 3600 Sekunden sein. Wird erst gespeichert, wenn das stimmt.',
    errTimeout: 'Verfall muss 10 bis 1440 Minuten sein. Wird erst gespeichert, wenn das stimmt.',
    status: 'Live-Status lesen',
    off: 'aus',
    waiting: 'wartet auf ein Quorum',
    synced: 'gestellt',
    standby: 'Standby',
    sources: 'Quellen {n}/{q}',
    last: 'zuletzt gestellt {t}',
    never: 'noch nie gestellt',
    now: 'Uhr des Nodes {t} UTC',
    reasons: {
      'clock already set': 'Uhr war schon gestellt',
      'set by admin': 'von einem Admin gestellt',
      GPS: 'per GPS gestellt',
      NTP: 'per NTP gestellt',
      'set elsewhere': 'anderweitig gestellt',
    },
  },
})

type Copy = (typeof copy)[keyof typeof copy]

export function meshClockStatusText(s: MeshClockStatus, c: Copy): string {
  const parts: string[] = []
  if (s.state === 'off') parts.push(c.off)
  else if (s.state === 'standby') {
    const reasons = c.reasons as Record<string, string>
    parts.push(`${c.standby} (${(s.reason && reasons[s.reason]) || s.reason || '-'})`)
  } else {
    parts.push(s.state === 'synced' ? c.synced : c.waiting)
    if (s.sources !== null && s.quorum !== null) parts.push(c.sources.replace('{n}', String(s.sources)).replace('{q}', String(s.quorum)))
    parts.push(s.last ? c.last.replace('{t}', s.last + (s.step ? ` (${s.step})` : '')) : c.never)
  }
  if (s.now) parts.push(c.now.replace('{t}', s.now))
  return parts.join(', ')
}

const toNum = (v: string) => (v === '' ? NaN : Number(v))

// DMC repeater mesh clock sync (`clock mesh`), gated on device.meshClock by the parent.
export default function MeshClockForm({ value, onChange, onSendCommand }: Props) {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const [status, setStatus] = useState<MeshClockStatus | null | undefined>(undefined)
  const patch = (p: Partial<MeshClockSettings>) => onChange({ ...value, ...p })
  const error = validateMeshClock(value)
  const errorText = error === 'quorum' ? c.errQuorum : error === 'window' ? c.errWindow : error === 'timeout' ? c.errTimeout : ''
  const shown = (n: number) => (Number.isNaN(n) ? '' : n)

  return (
    <div>
      <label className="check-row">
        <input type="checkbox" checked={value.enabled} onChange={e => patch({ enabled: e.target.checked })} />
        {c.enable}
      </label>
      <div className="field-row">
        <div className="field-group">
          <label htmlFor="meshclock-quorum">{c.quorum}</label>
          <input
            id="meshclock-quorum" type="number" min={MESH_CLOCK_QUORUM.min} max={MESH_CLOCK_QUORUM.max}
            className={error === 'quorum' ? 'input-error' : ''}
            value={shown(value.quorum)} onChange={e => patch({ quorum: toNum(e.target.value) })}
          />
        </div>
        <div className="field-group">
          <label htmlFor="meshclock-window">{c.window}</label>
          <input
            id="meshclock-window" type="number" min={MESH_CLOCK_WINDOW.min} max={MESH_CLOCK_WINDOW.max}
            className={error === 'window' ? 'input-error' : ''}
            value={shown(value.window)} onChange={e => patch({ window: toNum(e.target.value) })}
          />
        </div>
        <div className="field-group">
          <label htmlFor="meshclock-timeout">{c.timeout}</label>
          <input
            id="meshclock-timeout" type="number" min={MESH_CLOCK_TIMEOUT.min} max={MESH_CLOCK_TIMEOUT.max}
            className={error === 'timeout' ? 'input-error' : ''}
            value={shown(value.timeout)} onChange={e => patch({ timeout: toNum(e.target.value) })}
          />
        </div>
      </div>
      {!value.paramsKnown && <p className="field-hint">{c.unknown}</p>}
      {errorText && <p className="field-error" role="alert">{errorText}</p>}
      <button
        className="btn" type="button"
        onClick={async () => setStatus(parseMeshClockStatus(await onSendCommand('clock mesh')))}
      >
        {c.status}
      </button>
      {status !== undefined && (
        <span className="ml-5" data-testid="meshclock-status">{status ? meshClockStatusText(status, c) : '-'}</span>
      )}
    </div>
  )
}
