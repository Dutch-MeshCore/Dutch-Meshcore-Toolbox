import { useState } from 'react'
import { Link } from 'react-router-dom'
import { defineCopy, pickCopy } from '../../locales'
import { useLang } from '../../hooks/useLang'
import {
  type FleetStatus, type FleetKeySlot, type FleetLevel,
  FLEET_LEVELS, FLEET_ACK_SPREAD_MAX, FLEET_STAT_KEYS,
  parseFleetStatus, parseFleetKeys, parseFleetStats, isValidFleetChannel, isValidFleetPubKey,
  normalizeFleetTags, fleetCmd,
} from '../../lib/config/fleetCommands'

interface Props {
  /** Status read on connect. */
  initial: FleetStatus
  onSendCommand: (cmd: string) => Promise<string>
}

const copy = defineCopy('fleetForm', {
  en: {
    intro: 'Enrol this repeater for signed fleet jobs. These settings are sent right away (not with Save) and are not part of a backup: the node never shows the channel secret or the keys again.',
    state: 'Fleet jobs',
    on: 'on', off: 'off',
    channelSet: 'channel set', channelNone: 'no channel',
    keys: '{n} key(s)',
    maxLevel: 'max level {l}',
    last: 'last job {k}:{n} {s}',
    switchOn: 'Switch on', switchOff: 'Switch off',
    refresh: 'Refresh',
    channel: 'Fleet channel (#name, or 32/64 hex)',
    setChannel: 'Set channel',
    slot: 'Key slot {n}',
    empty: 'empty',
    pubKey: 'Admin public key (hex or base64)',
    level: 'Level',
    setKey: 'Set key',
    delKey: 'Remove',
    tags: 'Tags (a-z 0-9 . _ -, comma separated, up to 8)',
    setTags: 'Save tags',
    maxLevelLabel: 'Highest level this node accepts',
    setMaxLevel: 'Set',
    ackSpread: 'Ack spread (0-600 s)',
    setAckSpread: 'Set',
    stats: 'Read counters',
    reply: 'Node replied: {r}',
    invalid: 'Not valid, not sent.',
    signer: 'Sign jobs for the fleet on the fleet jobs page.',
  },
  nl: {
    intro: 'Meld deze repeater aan voor ondertekende fleet-jobs. Deze instellingen gaan direct naar de node (niet met Opslaan) en zitten niet in een back-up: de node laat het kanaalgeheim en de sleutels nooit meer zien.',
    state: 'Fleet-jobs',
    on: 'aan', off: 'uit',
    channelSet: 'kanaal ingesteld', channelNone: 'geen kanaal',
    keys: '{n} sleutel(s)',
    maxLevel: 'max. niveau {l}',
    last: 'laatste job {k}:{n} {s}',
    switchOn: 'Aanzetten', switchOff: 'Uitzetten',
    refresh: 'Vernieuwen',
    channel: 'Fleet-kanaal (#naam, of 32/64 hex)',
    setChannel: 'Kanaal instellen',
    slot: 'Sleutelplaats {n}',
    empty: 'leeg',
    pubKey: 'Publieke beheersleutel (hex of base64)',
    level: 'Niveau',
    setKey: 'Sleutel instellen',
    delKey: 'Verwijderen',
    tags: 'Tags (a-z 0-9 . _ -, kommagescheiden, max. 8)',
    setTags: 'Tags opslaan',
    maxLevelLabel: 'Hoogste niveau dat deze node accepteert',
    setMaxLevel: 'Instellen',
    ackSpread: 'Ack-spreiding (0-600 s)',
    setAckSpread: 'Instellen',
    stats: 'Tellers lezen',
    reply: 'Antwoord van de node: {r}',
    invalid: 'Ongeldig, niet verstuurd.',
    signer: 'Onderteken jobs voor de fleet op de pagina fleet-jobs.',
  },
  de: {
    intro: 'Diesen Repeater für signierte Fleet-Jobs anmelden. Diese Einstellungen gehen sofort an den Node (nicht mit Speichern) und sind nicht im Backup: der Node zeigt das Kanalgeheimnis und die Schlüssel nie wieder an.',
    state: 'Fleet-Jobs',
    on: 'an', off: 'aus',
    channelSet: 'Kanal gesetzt', channelNone: 'kein Kanal',
    keys: '{n} Schlüssel',
    maxLevel: 'max. Stufe {l}',
    last: 'letzter Job {k}:{n} {s}',
    switchOn: 'Einschalten', switchOff: 'Ausschalten',
    refresh: 'Aktualisieren',
    channel: 'Fleet-Kanal (#name oder 32/64 Hex)',
    setChannel: 'Kanal setzen',
    slot: 'Schlüsselplatz {n}',
    empty: 'leer',
    pubKey: 'Öffentlicher Admin-Schlüssel (Hex oder Base64)',
    level: 'Stufe',
    setKey: 'Schlüssel setzen',
    delKey: 'Entfernen',
    tags: 'Tags (a-z 0-9 . _ -, kommagetrennt, bis 8)',
    setTags: 'Tags speichern',
    maxLevelLabel: 'Höchste Stufe, die dieser Node annimmt',
    setMaxLevel: 'Setzen',
    ackSpread: 'Ack-Streuung (0-600 s)',
    setAckSpread: 'Setzen',
    stats: 'Zähler lesen',
    reply: 'Antwort des Nodes: {r}',
    invalid: 'Ungültig, nicht gesendet.',
    signer: 'Jobs für die Fleet auf der Seite Fleet-Jobs signieren.',
  },
})

type Copy = (typeof copy)[keyof typeof copy]

export function fleetStatusText(s: FleetStatus, c: Copy): string {
  const parts = [
    s.enabled ? c.on : c.off,
    s.channelSet ? c.channelSet : c.channelNone,
    c.keys.replace('{n}', String(s.keys)),
    `tags ${s.tags.length ? s.tags.join(',') : '-'}`,
    c.maxLevel.replace('{l}', s.maxLevel),
  ]
  if (s.last) parts.push(c.last.replace('{k}', s.last.keyId).replace('{n}', String(s.last.counter)).replace('{s}', s.last.status))
  return parts.join(', ')
}

// DMC repeater fleet enrolment, gated on device.fleet by the parent.
export default function FleetForm({ initial, onSendCommand }: Props) {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const [status, setStatus] = useState<FleetStatus>(initial)
  const [slots, setSlots] = useState<FleetKeySlot[] | null>(null)
  const [message, setMessage] = useState('')
  const [stats, setStats] = useState('')
  const [channel, setChannel] = useState('')
  const [tags, setTags] = useState(initial.tags.join(','))
  const [maxLevel, setMaxLevel] = useState<FleetLevel>(
    (FLEET_LEVELS as readonly string[]).includes(initial.maxLevel) ? initial.maxLevel as FleetLevel : 'config')
  const [ackSpread, setAckSpread] = useState('30')
  const [pub, setPub] = useState<[string, string]>(['', ''])
  const [level, setLevel] = useState<[FleetLevel, FleetLevel]>(['admin', 'keys'])

  async function refresh() {
    const st = parseFleetStatus(await onSendCommand(fleetCmd.status()))
    if (st) setStatus(st)
    setSlots(parseFleetKeys(await onSendCommand(fleetCmd.keys())))
  }

  async function run(cmd: string | null) {
    if (cmd === null) { setMessage(c.invalid); return }
    const reply = await onSendCommand(cmd)
    setMessage(c.reply.replace('{r}', reply.replace(/^>\s*/, '').trim() || '-'))
    await refresh()
  }

  const slotInfo = (n: 0 | 1) => {
    const s = slots?.find(x => x.slot === n)
    if (!s) return ''
    return s.keyId ? `${s.keyId} ${s.level ?? ''}`.trim() : c.empty
  }

  return (
    <div>
      <p className="field-hint">{c.intro}</p>
      <p data-testid="fleet-status"><strong>{c.state}:</strong> {fleetStatusText(status, c)}</p>
      <div>
        <button className="btn" type="button" onClick={() => run(fleetCmd.enable(!status.enabled))}>
          {status.enabled ? c.switchOff : c.switchOn}
        </button>
        <button className="btn ml-5" type="button" onClick={refresh}>{c.refresh}</button>
      </div>

      <div className="field-group mt-5">
        <label htmlFor="fleet-channel">{c.channel}</label>
        <div className="filter-channel-add">
          <input
            id="fleet-channel" type="password" autoComplete="off" spellCheck={false}
            value={channel} onChange={e => setChannel(e.target.value)}
          />
          <button
            className="btn" type="button"
            onClick={() => run(isValidFleetChannel(channel) ? fleetCmd.channel(channel) : null).then(() => setChannel(''))}
          >
            {c.setChannel}
          </button>
        </div>
      </div>

      {([0, 1] as const).map(n => (
        <div className="field-group mt-5" key={n}>
          <label htmlFor={`fleet-key-${n}`}>
            {c.slot.replace('{n}', String(n))}{slots ? `: ${slotInfo(n)}` : ''}
          </label>
          <div className="filter-channel-add">
            <input
              id={`fleet-key-${n}`} placeholder={c.pubKey} aria-label={`${c.slot.replace('{n}', String(n))}: ${c.pubKey}`}
              spellCheck={false} value={pub[n]}
              onChange={e => setPub(p => (n === 0 ? [e.target.value, p[1]] : [p[0], e.target.value]))}
            />
            <select
              aria-label={`${c.slot.replace('{n}', String(n))}: ${c.level}`} value={level[n]}
              onChange={e => setLevel(l => (n === 0 ? [e.target.value as FleetLevel, l[1]] : [l[0], e.target.value as FleetLevel]))}
            >
              {FLEET_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
            <button
              className="btn" type="button"
              onClick={() => run(isValidFleetPubKey(pub[n]) ? fleetCmd.keySet(n, pub[n], level[n]) : null)}
            >
              {c.setKey}
            </button>
            <button className="btn" type="button" onClick={() => run(fleetCmd.keyDel(n))}>{c.delKey}</button>
          </div>
        </div>
      ))}

      <div className="field-group mt-5">
        <label htmlFor="fleet-tags">{c.tags}</label>
        <div className="filter-channel-add">
          <input id="fleet-tags" spellCheck={false} value={tags} onChange={e => setTags(e.target.value)} />
          <button
            className="btn" type="button"
            onClick={() => { const v = normalizeFleetTags(tags); run(v === null ? null : fleetCmd.tags(v)) }}
          >
            {c.setTags}
          </button>
        </div>
      </div>

      <div className="field-row mt-5">
        <div className="field-group">
          <label htmlFor="fleet-maxlevel">{c.maxLevelLabel}</label>
          <div className="filter-channel-add">
            <select id="fleet-maxlevel" value={maxLevel} onChange={e => setMaxLevel(e.target.value as FleetLevel)}>
              {FLEET_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
            <button className="btn" type="button" onClick={() => run(fleetCmd.maxLevel(maxLevel))}>{c.setMaxLevel}</button>
          </div>
        </div>
        <div className="field-group">
          <label htmlFor="fleet-ackspread">{c.ackSpread}</label>
          <div className="filter-channel-add">
            <input
              id="fleet-ackspread" type="number" min={0} max={FLEET_ACK_SPREAD_MAX}
              value={ackSpread} onChange={e => setAckSpread(e.target.value)}
            />
            <button
              className="btn" type="button"
              onClick={() => {
                const v = Number(ackSpread)
                run(Number.isInteger(v) && v >= 0 && v <= FLEET_ACK_SPREAD_MAX ? fleetCmd.ackSpread(v) : null)
              }}
            >
              {c.setAckSpread}
            </button>
          </div>
        </div>
      </div>

      {message && <p className="field-hint" role="status" data-testid="fleet-message">{message}</p>}

      <div className="mt-5">
        <button
          className="btn" type="button"
          onClick={async () => {
            const s = parseFleetStats(await onSendCommand(fleetCmd.stats()))
            setStats(s ? FLEET_STAT_KEYS.map(k => `${k} ${s[k] ?? '?'}`).join(', ') : '-')
          }}
        >
          {c.stats}
        </button>
        {stats && <span className="ml-5" data-testid="fleet-stats">{stats}</span>}
      </div>
      <p className="field-hint mt-5"><Link to="/fleet-jobs">{c.signer}</Link></p>
    </div>
  )
}
