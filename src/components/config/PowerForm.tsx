import { useState } from 'react'
import { defineCopy, pickCopy } from '../../locales'
import { useLang } from '../../hooks/useLang'
import {
  type PowerSettings, type RxpsLevel, type CpuFreq, type RxpsReading,
  RXPS_LEVELS, CPU_FREQS, parseRxps,
} from '../../lib/config/powerCommands'

interface Props {
  value: PowerSettings
  onChange: (next: PowerSettings) => void
  onSendCommand: (cmd: string) => Promise<string>
}

const copy = defineCopy('powerForm', {
  en: {
    rxps: 'Receive power save (radio.rxps)',
    rxpsOff: 'Off',
    rxpsLevel: 'Level {n}',
    rxpsHint: 'Level 1 keeps the most margin, 3 saves the most. At SF9 and above there is little room to sleep. Nodes older than v1.16 send a shorter preamble at SF7/8 and can be missed.',
    cpu: 'CPU clock (cpu.freq)',
    cpuDefault: 'Firmware default',
    cpuHint: '240 MHz is not available on ESP32-C3, C6 and H2, and observer (MQTT) builds refuse 80 MHz; the node answers with an error there.',
    read: 'Read receive duty cycle',
    listen: 'listening {pct}% (rx {rx} ms, sleep {sleep} ms)',
    inactive: 'inactive: the preamble is too short to sleep at these radio settings',
    off: 'off',
  },
  nl: {
    rxps: 'Stroombesparing bij ontvangen (radio.rxps)',
    rxpsOff: 'Uit',
    rxpsLevel: 'Niveau {n}',
    rxpsHint: 'Niveau 1 houdt de meeste marge, 3 bespaart het meest. Vanaf SF9 is er weinig ruimte om te slapen. Nodes ouder dan v1.16 sturen op SF7/8 een kortere preamble en kunnen gemist worden.',
    cpu: 'CPU-klok (cpu.freq)',
    cpuDefault: 'Standaard van de firmware',
    cpuHint: '240 MHz bestaat niet op ESP32-C3, C6 en H2, en observer-builds (MQTT) weigeren 80 MHz; de node geeft daar een foutmelding.',
    read: 'Ontvangst-dutycycle lezen',
    listen: 'luistert {pct}% (rx {rx} ms, slaap {sleep} ms)',
    inactive: 'inactief: de preamble is te kort om te slapen bij deze radio-instellingen',
    off: 'uit',
  },
  de: {
    rxps: 'Stromsparen beim Empfang (radio.rxps)',
    rxpsOff: 'Aus',
    rxpsLevel: 'Stufe {n}',
    rxpsHint: 'Stufe 1 lässt die meiste Reserve, 3 spart am meisten. Ab SF9 bleibt wenig Raum zum Schlafen. Nodes älter als v1.16 senden bei SF7/8 eine kürzere Präambel und können verpasst werden.',
    cpu: 'CPU-Takt (cpu.freq)',
    cpuDefault: 'Standard der Firmware',
    cpuHint: '240 MHz gibt es auf ESP32-C3, C6 und H2 nicht, und Observer-Builds (MQTT) lehnen 80 MHz ab; der Node antwortet dort mit einem Fehler.',
    read: 'Empfangs-Duty-Cycle lesen',
    listen: 'hört {pct}% (rx {rx} ms, Schlaf {sleep} ms)',
    inactive: 'inaktiv: die Präambel ist bei diesen Funkeinstellungen zu kurz zum Schlafen',
    off: 'aus',
  },
})

type Copy = (typeof copy)[keyof typeof copy]

export function rxpsReadingText(r: RxpsReading, c: Copy): string {
  if (r.level === 'off') return c.off
  const head = c.rxpsLevel.replace('{n}', String(r.level))
  if (r.inactive) return `${head}, ${c.inactive}`
  if (r.listenPct === null) return head
  return `${head}, ${c.listen.replace('{pct}', String(r.listenPct)).replace('{rx}', String(r.rxMs)).replace('{sleep}', String(r.sleepMs))}`
}

// DMC power settings: radio.rxps (SX126x) and cpu.freq (ESP32). Each control only
// shows when the node supports it (the parent hides the panel when neither does).
export default function PowerForm({ value, onChange, onSendCommand }: Props) {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const [reading, setReading] = useState<RxpsReading | null | undefined>(undefined)

  return (
    <div>
      {value.rxps !== null && (
        <div className="field-group">
          <label htmlFor="power-rxps">{c.rxps}</label>
          <select
            id="power-rxps" value={String(value.rxps)}
            onChange={e => onChange({ ...value, rxps: (e.target.value === 'off' ? 'off' : Number(e.target.value)) as RxpsLevel })}
          >
            {RXPS_LEVELS.map(l => (
              <option key={l} value={String(l)}>{l === 'off' ? c.rxpsOff : c.rxpsLevel.replace('{n}', String(l))}</option>
            ))}
          </select>
          <span className="field-hint">{c.rxpsHint}</span>
          <div className="mt-5">
            <button
              className="btn" type="button"
              onClick={async () => setReading(parseRxps(await onSendCommand('get radio.rxps')))}
            >
              {c.read}
            </button>
            {reading !== undefined && (
              <span className="ml-5" data-testid="power-rxps-status">{reading ? rxpsReadingText(reading, c) : '-'}</span>
            )}
          </div>
        </div>
      )}
      {value.cpuFreq !== null && (
        <div className="field-group mt-5">
          <label htmlFor="power-cpu">{c.cpu}</label>
          <select
            id="power-cpu" value={String(value.cpuFreq)}
            onChange={e => onChange({ ...value, cpuFreq: (e.target.value === 'default' ? 'default' : Number(e.target.value)) as CpuFreq })}
          >
            {CPU_FREQS.map(f => (
              <option key={f} value={String(f)}>{f === 'default' ? c.cpuDefault : `${f} MHz`}</option>
            ))}
          </select>
          <span className="field-hint">{c.cpuHint}</span>
        </div>
      )}
    </div>
  )
}
