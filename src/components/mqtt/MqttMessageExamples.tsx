// Example MQTT messages per observer firmware, so subscribers can adjust analyzers
// to the payloads. The data lives in src/data/mqttMessages.ts.
import { useState } from 'react'
import { defineCopy, pickCopy } from '../../locales'
import { useLang } from '../../hooks/useLang'
import type { Lang } from '../../i18n'
import SectionHeading from '../page/SectionHeading'
import CopyButton from '../page/CopyButton'
import { MQTT_EXAMPLES, type MqttFirmwareId } from '../../data/mqttMessages'

const copy = defineCopy('mqttMessages', {
  en: {
    title: 'Messages per firmware',
    intro: 'What a DMC observer publishes, with an example of every message, for anyone who subscribes to the collectors or builds an analyzer. Topics are meshcore/{IATA}/{PUBLIC_KEY}/<type>, with the 64-hex public key. Examples are from the dev firmware of 4 December 2026; the filter and config payloads were produced by the firmware\'s own code.',
    notes: [
      'Timestamps are UTC with an explicit +00:00 offset. In packets, the numeric fields are JSON strings.',
      'status is retained where the preset of the broker allows it; not on custom slots. The intervals in config are in milliseconds (neighbors_interval too). filter and config are DMC extensions: by default only the DutchMeshCore collectors and custom slots get them (set mqttN.extras none|filter|config|all).',
      'filter counters are cumulative and saturate: difference consecutive samples for rates, and use boot_id and uptime_secs to spot a reboot. Blocks such as clock_mesh, radio2, fleet and battery_gate are always present; read their enabled field first.',
      'Observer builds from after 31 December 2026 add freq_error to packets: how far beside the frequency of the observer the packet was sent, in Hz (our frequency minus that of the transmitter). Only compare values of the same observer. By default only the DutchMeshCore brokers and the EU analyzer get it; turn it on for another broker with set mqttN.freqerror on. It is optional: a missing field means not measured (a sent packet, or a radio that cannot measure it), and 0 is a measured value.',
      'Keys and secrets are never published: watch_private lists channel names only, config carries no passwords, fleet keys or channel secrets.',
      'Observer builds with MeshCore PR #148 (merged 19 December 2026) add the rules of 18 December 2026 to filter: totals.loop, whitelist, unscoped, multipart, advert_time, flow, key, sweep and dead, and the blocks loop, whitelist (with limit), unscoped, multipart, advert.time, path_first, keys and flow (with classes, table, sweep and dead). Older observers leave them out, so treat every one as optional. In those builds they are always present except keys, which is left out when no rule is set. A 0 in whitelist.limit.per_day, path_first.hops, flow.sweep.targets or flow.dead.requests means off; keys[].secs 0 means block.',
      'Observer builds from after 26 December 2026 add two more rules: totals.forged with the block forged (made-up hops: listed is the number of hashes on the list, 0 is off), and totals.air_gate with the block air_gate (airtime gate). air_gate.limit is a percentage of an hour, or null when no limit is known and nothing is dropped; air_gate.over counts the neighbours at the limit now, with the gate off too. Over SNMP they are .7.57 to .7.63, with the limit in tenths of a percent (0 is no limit).',
      'With every list full, a filter message can reach about 7.5 KB in v1.19.0.1 and about 10 KB in dev builds. A message that does not fit the observer\'s buffer is dropped whole, not cut off.',
    ],
    firmware: 'Firmware',
    names: { repeater: 'Repeater observer', roomServer: 'Room server observer', companion: 'Companion observer' },
    topics: {
      status: 'Node status and counters. Sent on connect and every mqtt.interval minutes; retained.',
      packets: 'One message per packet heard (rx) or sent (tx). SNR, RSSI, score and freq_error only on rx; path only on direct-routed packets.',
      raw: 'The raw packet as hex, when set mqtt.raw on.',
      neighbors: 'Zero-hop repeater neighbours with SNR, age and scopes, after discover.scopes or periodically.',
      filter: 'Packet filter counters and settings, plus the live state of the region gate, battery gate, mesh clock, radio2 and fleet. Every mqtt.filter.interval seconds (repeater only).',
      config: 'The node\'s non-sensitive settings. Opt-in: set mqtt.config on (repeater only).',
    },
    noneTopics: 'Not published by this firmware: {list}.',
  },
  nl: {
    title: 'Berichten per firmware',
    intro: 'Wat een DMC-observer publiceert, met een voorbeeld van elk bericht, voor wie zich abonneert op de collectors of een analyzer bouwt. Topics zijn meshcore/{IATA}/{PUBLIC_KEY}/<type>, met de publieke sleutel in 64 hex-tekens. De voorbeelden komen van de dev-firmware van 4 december 2026; de filter- en config-berichten zijn door de code van de firmware zelf gemaakt.',
    notes: [
      'Tijdstempels zijn UTC met een expliciete +00:00. In packets zijn de numerieke velden JSON-strings.',
      'status wordt bewaard (retained) waar de preset van de broker dat toestaat; niet op eigen (custom) slots. De intervallen in config zijn in milliseconden (ook neighbors_interval). filter en config zijn DMC-uitbreidingen: standaard krijgen alleen de DutchMeshCore-collectors en eigen (custom) slots ze (set mqttN.extras none|filter|config|all).',
      'De tellers in filter lopen op en verzadigen: neem het verschil tussen opeenvolgende berichten voor snelheden, en gebruik boot_id en uptime_secs om een herstart te zien. Blokken als clock_mesh, radio2, fleet en battery_gate zijn er altijd; lees eerst hun veld enabled.',
      'Observer-builds van na 31 december 2026 voegen freq_error toe aan packets: hoe ver naast de frequentie van de observer het pakket is verzonden, in Hz (onze frequentie min die van de zender). Vergelijk alleen waarden van dezelfde observer. Standaard krijgen alleen de DutchMeshCore-brokers en de EU-analyzer het; zet het voor een andere broker aan met set mqttN.freqerror on. Het veld is optioneel: ontbreekt het, dan is er niet gemeten (een verzonden pakket, of een radio die het niet kan meten), en 0 is een gemeten waarde.',
      'Sleutels en geheimen worden nooit gepubliceerd: watch_private bevat alleen kanaalnamen, config bevat geen wachtwoorden, fleet-sleutels of kanaalgeheimen.',
      'Observer-builds met MeshCore PR #148 (samengevoegd op 19 december 2026) voegen de regels van 18 december 2026 aan filter toe: totals.loop, whitelist, unscoped, multipart, advert_time, flow, key, sweep en dead, en de blokken loop, whitelist (met limit), unscoped, multipart, advert.time, path_first, keys en flow (met classes, table, sweep en dead). Oudere observers laten ze weg, dus behandel ze allemaal als optioneel. In die builds zijn ze er altijd, behalve keys, dat wegvalt als er geen regel is. Een 0 in whitelist.limit.per_day, path_first.hops, flow.sweep.targets of flow.dead.requests betekent uit; keys[].secs 0 betekent blokkeren.',
      'Observer-builds van na 26 december 2026 voegen nog twee regels toe: totals.forged met het blok forged (verzonnen hops: listed is het aantal hashes op de lijst, 0 is uit), en totals.air_gate met het blok air_gate (zendtijdlimiet). air_gate.limit is een percentage van een uur, of null als er geen limiet bekend is en er niets wordt gedropt; air_gate.over telt de buren die nu aan de limiet zitten, ook met de limiet uit. Via SNMP zijn het .7.57 tot en met .7.63, met de limiet in tienden van een procent (0 is geen limiet).',
      'Met alle lijsten vol kan een filter-bericht ongeveer 7,5 KB worden in v1.19.0.1 en ongeveer 10 KB in dev-builds. Een bericht dat niet in de buffer van de observer past, valt helemaal weg en wordt niet afgekapt.',
    ],
    firmware: 'Firmware',
    names: { repeater: 'Repeater-observer', roomServer: 'Room-server-observer', companion: 'Companion-observer' },
    topics: {
      status: 'Status en tellers van de node. Bij verbinden en elke mqtt.interval minuten; retained.',
      packets: 'Eén bericht per gehoord (rx) of verzonden (tx) pakket. SNR, RSSI, score en freq_error alleen bij rx; path alleen bij direct-gerouteerde pakketten.',
      raw: 'Het ruwe pakket als hex, met set mqtt.raw on.',
      neighbors: 'Zero-hop-buurrepeaters met SNR, leeftijd en scopes, na discover.scopes of periodiek.',
      filter: 'Tellers en instellingen van het pakketfilter, plus de live toestand van regiopoort, batterijpoort, mesh-klok, radio2 en fleet. Elke mqtt.filter.interval seconden (alleen repeater).',
      config: 'De niet-gevoelige instellingen van de node. Opt-in: set mqtt.config on (alleen repeater).',
    },
    noneTopics: 'Niet gepubliceerd door deze firmware: {list}.',
  },
  de: {
    title: 'Nachrichten pro Firmware',
    intro: 'Was ein DMC-Observer veröffentlicht, mit einem Beispiel jeder Nachricht, für alle, die die Collector abonnieren oder einen Analyzer bauen. Topics sind meshcore/{IATA}/{PUBLIC_KEY}/<type>, mit dem öffentlichen Schlüssel in 64 Hex-Zeichen. Die Beispiele stammen von der Dev-Firmware vom 4. Dezember 2026; die filter- und config-Nachrichten wurden vom Code der Firmware selbst erzeugt.',
    notes: [
      'Zeitstempel sind UTC mit explizitem +00:00. In packets sind die numerischen Felder JSON-Strings.',
      'status wird gespeichert (retained), wo das Preset des Brokers es erlaubt; nicht auf eigenen (custom) Slots. Die Intervalle in config sind in Millisekunden (auch neighbors_interval). filter und config sind DMC-Erweiterungen: standardmäßig bekommen sie nur die DutchMeshCore-Collector und eigene (custom) Slots (set mqttN.extras none|filter|config|all).',
      'Die Zähler in filter laufen auf und sättigen: für Raten die Differenz aufeinanderfolgender Nachrichten nehmen, und mit boot_id und uptime_secs einen Neustart erkennen. Blöcke wie clock_mesh, radio2, fleet und battery_gate sind immer da; zuerst ihr Feld enabled lesen.',
      'Observer-Builds nach dem 31. Dezember 2026 ergänzen packets um freq_error: wie weit neben der Frequenz des Observers das Paket gesendet wurde, in Hz (unsere Frequenz minus die des Senders). Nur Werte desselben Observers vergleichen. Standardmäßig bekommen es nur die DutchMeshCore-Broker und der EU-Analyzer; für einen anderen Broker mit set mqttN.freqerror on einschalten. Das Feld ist optional: fehlt es, wurde nicht gemessen (ein gesendetes Paket oder ein Funkchip, der es nicht messen kann), und 0 ist ein gemessener Wert.',
      'Schlüssel und Geheimnisse werden nie veröffentlicht: watch_private enthält nur Kanalnamen, config enthält keine Passwörter, Fleet-Schlüssel oder Kanalgeheimnisse.',
      'Observer-Builds mit MeshCore PR #148 (zusammengeführt am 19. Dezember 2026) ergänzen filter um die Regeln vom 18. Dezember 2026: totals.loop, whitelist, unscoped, multipart, advert_time, flow, key, sweep und dead, und die Blöcke loop, whitelist (mit limit), unscoped, multipart, advert.time, path_first, keys und flow (mit classes, table, sweep und dead). Ältere Observer lassen sie weg, also behandle jedes als optional. In diesen Builds sind sie immer da, außer keys, das ohne Regel fehlt. Eine 0 in whitelist.limit.per_day, path_first.hops, flow.sweep.targets oder flow.dead.requests heißt aus; keys[].secs 0 heißt blockieren.',
      'Observer-Builds nach dem 26. Dezember 2026 ergänzen zwei weitere Regeln: totals.forged mit dem Block forged (erfundene Hops: listed ist die Zahl der Hashes auf der Liste, 0 ist aus) und totals.air_gate mit dem Block air_gate (Sendezeit-Sperre). air_gate.limit ist ein Prozentsatz einer Stunde oder null, wenn kein Limit bekannt ist und nichts verworfen wird; air_gate.over zählt die Nachbarn, die gerade am Limit sind, auch bei ausgeschalteter Sperre. Über SNMP sind es .7.57 bis .7.63, mit dem Limit in Zehntelprozent (0 ist kein Limit).',
      'Mit allen Listen voll kann eine filter-Nachricht in v1.19.0.1 etwa 7,5 KB und in Dev-Builds etwa 10 KB groß werden. Eine Nachricht, die nicht in den Puffer des Observers passt, fällt ganz weg und wird nicht abgeschnitten.',
    ],
    firmware: 'Firmware',
    names: { repeater: 'Repeater-Observer', roomServer: 'Room-Server-Observer', companion: 'Companion-Observer' },
    topics: {
      status: 'Status und Zähler des Nodes. Beim Verbinden und alle mqtt.interval Minuten; retained.',
      packets: 'Eine Nachricht pro gehörtem (rx) oder gesendetem (tx) Paket. SNR, RSSI, score und freq_error nur bei rx; path nur bei direkt gerouteten Paketen.',
      raw: 'Das rohe Paket als Hex, mit set mqtt.raw on.',
      neighbors: 'Zero-Hop-Nachbarrepeater mit SNR, Alter und Scopes, nach discover.scopes oder periodisch.',
      filter: 'Zähler und Einstellungen des Paketfilters, dazu der Live-Zustand von Regionssperre, Batteriesperre, Mesh-Uhr, radio2 und Fleet. Alle mqtt.filter.interval Sekunden (nur Repeater).',
      config: 'Die nicht sensiblen Einstellungen des Nodes. Opt-in: set mqtt.config on (nur Repeater).',
    },
    noneTopics: 'Von dieser Firmware nicht veröffentlicht: {list}.',
  },
})

const ALL_TYPES = ['status', 'packets', 'raw', 'neighbors', 'filter', 'config'] as const
const FIRMWARES: MqttFirmwareId[] = ['repeater', 'roomServer', 'companion']

export function mqttMessagesTitle(lang: Lang): string {
  return pickCopy(copy, lang).title
}

export default function MqttMessageExamples() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const [fw, setFw] = useState<MqttFirmwareId>('repeater')
  const examples = MQTT_EXAMPLES[fw]
  const missing = ALL_TYPES.filter(t => !examples.some(e => e.type === t))

  return (
    <section className="mqtt-messages">
      <SectionHeading id="messages" className="section-title">{c.title}</SectionHeading>
      <p>{c.intro}</p>
      <ul>{c.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
      <div className="field-group">
        <label htmlFor="mqtt-messages-fw">{c.firmware}</label>
        <select id="mqtt-messages-fw" value={fw} onChange={e => setFw(e.target.value as MqttFirmwareId)}>
          {FIRMWARES.map(f => <option key={f} value={f}>{(c.names as Record<string, string>)[f]}</option>)}
        </select>
      </div>
      {missing.length > 0 && <p className="field-hint">{c.noneTopics.replace('{list}', missing.join(', '))}</p>}
      {examples.map(e => {
        const json = JSON.stringify(e.payload, null, 2)
        return (
          <details key={`${fw}-${e.type}`} className="info-panel" data-testid={`mqtt-example-${e.type}`}>
            <summary><code>meshcore/{'{IATA}'}/{'{PUBLIC_KEY}'}/{e.type}</code><span className="arrow">▼</span></summary>
            <div className="info-panel-body">
              <p>{(c.topics as Record<string, string>)[e.type]}</p>
              <CopyButton text={json} />
              <pre className="code-block">{json}</pre>
            </div>
          </details>
        )
      })}
    </section>
  )
}
