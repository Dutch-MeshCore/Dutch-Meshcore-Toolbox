// Fleet jobs: the browser counterpart of the firmware repo's tools/dmc_fleet.py.
// Make or load an admin key, sign a job (byte-identical to the Python tool), send it
// through a USB companion, and check acks. The private key never leaves this page.
import { useMemo, useState } from 'react'
import { defineCopy, pickCopy } from '../locales'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import CopyButton from '../components/page/CopyButton'
import {
  type FleetAckMode, type FleetJobError,
  FLEET_DATA_TYPE, FLEET_TEXT_MAX,
  generateSeed, parseSeed, seedFileContent, describeKey, channelSecret, buildJob, validateJob, jobExpiry,
  verifyAck, fromHex, toHex, loadLastCounter, storeLastCounter, companionSendFrame, parseCompanionReply,
} from '../lib/fleet/fleetJob'

const copy = defineCopy('fleetJobs', {
  en: {
    lead: 'Sign CLI jobs for your enrolled repeaters and send them over the fleet channel. Everything runs in this browser: the private key is never uploaded or stored.',
    keyTitle: '1. Admin key',
    keyIntro: 'A key file holds the private key as 64 hex characters, the same file tools/dmc_fleet.py writes. Anyone holding it can run jobs on your fleet: keep it off shared drives. This page forgets the key when you close or reload it.',
    generate: 'Make a new key',
    load: 'Load a key file',
    paste: 'Or paste the key (64 hex)',
    use: 'Use',
    badKey: 'That is not a 64-hex key.',
    download: 'Download key file',
    pubHex: 'Public key (hex)',
    pubB64: 'Public key (base64)',
    keyId: 'Key id',
    enrol: 'Enrol a repeater with this key (USB Setup, Fleet jobs panel, or its console). It needs DMC firmware v1.19.0.1 or newer; STM32 boards do not have fleet jobs:',
    enrolLevel: 'maxlevel admin lets this key change settings. Without it a repeater only accepts jobs that read.',
    noKey: 'Make or load a key first.',
    jobTitle: '2. Job',
    channel: 'Fleet channel (#name or 32/64 hex)',
    badChannel: 'Need #name or 32/64 hex characters.',
    target: 'Target',
    targetHint: '* every node; tag any of these; +tag must have; !tag must not have; @a1b2 public key prefix.',
    script: 'Commands (separated by ;)',
    bytes: '{n} of {max} bytes for target and commands',
    ack: 'Acks',
    ackNames: { none: 'none', errors: 'errors only', all: 'all' },
    done: 'Nodes that already ran it answer "done" (attendance after a re-send)',
    strict: 'Strict: refuse on nodes that already ran a newer job',
    expires: 'Expires after (hours, 0 = never)',
    runAt: 'Run at (optional, needs a set clock on the node)',
    counter: 'Job number',
    counterHint: 'Numbered 1, 2, 3 per key; this browser remembers the last one used. Nodes keep a window of 64, so do not skip ahead. Re-send a job with its own number.',
    sign: 'Sign job',
    errors: {
      target_empty: 'Fill in a target.',
      script_empty: 'Fill in at least one command.',
      too_long: 'Target and commands together are too long.',
      not_ascii: 'Only plain ASCII characters fit in a job.',
      counter: 'The job number must be 1 or higher.',
      too_many_commands: 'At most 8 commands per job.',
      time: 'The time is out of range.',
    },
    signed: 'Job {n}: {len} bytes, data type 0x{type}',
    blob: 'Signed job (hex)',
    json: 'As JSON (like dmc_fleet.py sign --json)',
    sendTitle: '3. Send through a USB companion',
    sendIntro: 'Connect a companion that has the fleet channel in its channel list. Pick its slot number for that channel; the companion floods the job.',
    channelIdx: 'Companion channel slot',
    send: 'Sign and send',
    sending: 'Sending...',
    sent: 'Job {n} sent.',
    sendError: 'The companion refused it (code {code}).',
    noAnswer: 'No answer from the companion.',
    noSerial: 'This browser has no Web Serial; use Chrome or Edge, or copy the hex above into another sender.',
    verifyTitle: '4. Check an ack',
    verifyIntro: 'Acks come back as messages on the fleet channel. Paste one with the node\'s public key to check it really came from that node.',
    nodePub: 'Node public key (hex)',
    ackLine: 'Ack line',
    verify: 'Check',
    valid: 'Valid: {c} {s} {r}',
    invalid: 'Not valid: the tag does not match.',
    mismatch: 'Not valid: this ack is from another node (key prefix differs).',
    notAck: 'This is not a fleet ack line.',
    badNode: 'Need the node\'s 64-hex public key.',
  },
  nl: {
    lead: 'Onderteken CLI-jobs voor je aangemelde repeaters en stuur ze over het fleet-kanaal. Alles draait in deze browser: de privésleutel wordt nooit geüpload of opgeslagen.',
    keyTitle: '1. Beheersleutel',
    keyIntro: 'Een sleutelbestand bevat de privésleutel als 64 hex-tekens, hetzelfde bestand dat tools/dmc_fleet.py schrijft. Wie het heeft, kan jobs op je fleet uitvoeren: zet het niet op gedeelde schijven. Deze pagina vergeet de sleutel als je hem sluit of herlaadt.',
    generate: 'Nieuwe sleutel maken',
    load: 'Sleutelbestand laden',
    paste: 'Of plak de sleutel (64 hex)',
    use: 'Gebruiken',
    badKey: 'Dat is geen sleutel van 64 hex-tekens.',
    download: 'Sleutelbestand downloaden',
    pubHex: 'Publieke sleutel (hex)',
    pubB64: 'Publieke sleutel (base64)',
    keyId: 'Sleutel-id',
    enrol: 'Meld een repeater aan met deze sleutel (USB Setup, paneel Fleet-jobs, of de console). Dit vraagt DMC-firmware v1.19.0.1 of nieuwer; STM32-borden hebben geen fleet-jobs:',
    enrolLevel: 'Met maxlevel admin mag deze sleutel instellingen wijzigen. Zonder die regel neemt een repeater alleen leesopdrachten aan.',
    noKey: 'Maak of laad eerst een sleutel.',
    jobTitle: '2. Job',
    channel: 'Fleet-kanaal (#naam of 32/64 hex)',
    badChannel: 'Nodig: #naam of 32/64 hex-tekens.',
    target: 'Doel',
    targetHint: '* elke node; tag een van deze; +tag moet hebben; !tag mag niet hebben; @a1b2 prefix van de publieke sleutel.',
    script: 'Commando\'s (gescheiden door ;)',
    bytes: '{n} van {max} bytes voor doel en commando\'s',
    ack: 'Acks',
    ackNames: { none: 'geen', errors: 'alleen fouten', all: 'alle' },
    done: 'Nodes die hem al uitvoerden antwoorden "done" (aanwezigheid na opnieuw sturen)',
    strict: 'Strikt: weigeren op nodes die al een nieuwere job uitvoerden',
    expires: 'Verloopt na (uur, 0 = nooit)',
    runAt: 'Uitvoeren om (optioneel, de node heeft een gezette klok nodig)',
    counter: 'Jobnummer',
    counterHint: 'Genummerd 1, 2, 3 per sleutel; deze browser onthoudt het laatst gebruikte. Nodes houden een venster van 64 bij, sla dus geen nummers over. Stuur een job opnieuw met zijn eigen nummer.',
    sign: 'Job ondertekenen',
    errors: {
      target_empty: 'Vul een doel in.',
      script_empty: 'Vul minstens één commando in.',
      too_long: 'Doel en commando\'s samen zijn te lang.',
      not_ascii: 'Alleen gewone ASCII-tekens passen in een job.',
      counter: 'Het jobnummer moet 1 of hoger zijn.',
      too_many_commands: 'Maximaal 8 commando\'s per job.',
      time: 'De tijd valt buiten bereik.',
    },
    signed: 'Job {n}: {len} bytes, datatype 0x{type}',
    blob: 'Ondertekende job (hex)',
    json: 'Als JSON (zoals dmc_fleet.py sign --json)',
    sendTitle: '3. Versturen via een USB-companion',
    sendIntro: 'Sluit een companion aan die het fleet-kanaal in zijn kanaallijst heeft. Kies het plaatsnummer van dat kanaal; de companion floodt de job.',
    channelIdx: 'Kanaalplaats op de companion',
    send: 'Ondertekenen en versturen',
    sending: 'Versturen...',
    sent: 'Job {n} verstuurd.',
    sendError: 'De companion weigerde (code {code}).',
    noAnswer: 'Geen antwoord van de companion.',
    noSerial: 'Deze browser heeft geen Web Serial; gebruik Chrome of Edge, of kopieer de hex hierboven naar een andere zender.',
    verifyTitle: '4. Een ack controleren',
    verifyIntro: 'Acks komen terug als berichten op het fleet-kanaal. Plak er een met de publieke sleutel van de node om te controleren dat hij echt van die node komt.',
    nodePub: 'Publieke sleutel van de node (hex)',
    ackLine: 'Ack-regel',
    verify: 'Controleren',
    valid: 'Geldig: {c} {s} {r}',
    invalid: 'Ongeldig: de tag klopt niet.',
    mismatch: 'Ongeldig: deze ack komt van een andere node (sleutelprefix verschilt).',
    notAck: 'Dit is geen fleet-ack-regel.',
    badNode: 'Nodig: de publieke sleutel van de node in 64 hex-tekens.',
  },
  de: {
    lead: 'CLI-Jobs für deine angemeldeten Repeater signieren und über den Fleet-Kanal senden. Alles läuft in diesem Browser: der private Schlüssel wird nie hochgeladen oder gespeichert.',
    keyTitle: '1. Admin-Schlüssel',
    keyIntro: 'Eine Schlüsseldatei enthält den privaten Schlüssel als 64 Hex-Zeichen, dieselbe Datei, die tools/dmc_fleet.py schreibt. Wer sie hat, kann Jobs auf deiner Fleet ausführen: nicht auf geteilten Laufwerken ablegen. Diese Seite vergisst den Schlüssel beim Schließen oder Neuladen.',
    generate: 'Neuen Schlüssel erzeugen',
    load: 'Schlüsseldatei laden',
    paste: 'Oder Schlüssel einfügen (64 Hex)',
    use: 'Verwenden',
    badKey: 'Das ist kein Schlüssel aus 64 Hex-Zeichen.',
    download: 'Schlüsseldatei herunterladen',
    pubHex: 'Öffentlicher Schlüssel (Hex)',
    pubB64: 'Öffentlicher Schlüssel (Base64)',
    keyId: 'Schlüssel-ID',
    enrol: 'Einen Repeater mit diesem Schlüssel anmelden (USB Setup, Panel Fleet-Jobs, oder seine Konsole). Das braucht DMC-Firmware v1.19.0.1 oder neuer; STM32-Boards haben keine Fleet-Jobs:',
    enrolLevel: 'Mit maxlevel admin darf dieser Schlüssel Einstellungen ändern. Ohne diese Zeile nimmt ein Repeater nur Leseaufträge an.',
    noKey: 'Erst einen Schlüssel erzeugen oder laden.',
    jobTitle: '2. Job',
    channel: 'Fleet-Kanal (#name oder 32/64 Hex)',
    badChannel: 'Nötig: #name oder 32/64 Hex-Zeichen.',
    target: 'Ziel',
    targetHint: '* jeder Node; tag einer davon; +tag muss haben; !tag darf nicht haben; @a1b2 Präfix des öffentlichen Schlüssels.',
    script: 'Befehle (getrennt durch ;)',
    bytes: '{n} von {max} Bytes für Ziel und Befehle',
    ack: 'Acks',
    ackNames: { none: 'keine', errors: 'nur Fehler', all: 'alle' },
    done: 'Nodes, die ihn schon ausgeführt haben, antworten "done" (Anwesenheit nach erneutem Senden)',
    strict: 'Strikt: auf Nodes ablehnen, die schon einen neueren Job ausgeführt haben',
    expires: 'Verfällt nach (Stunden, 0 = nie)',
    runAt: 'Ausführen um (optional, braucht eine gestellte Uhr auf dem Node)',
    counter: 'Jobnummer',
    counterHint: 'Pro Schlüssel 1, 2, 3 nummeriert; dieser Browser merkt sich die zuletzt benutzte. Nodes führen ein Fenster von 64, also keine Nummern überspringen. Einen Job mit seiner eigenen Nummer erneut senden.',
    sign: 'Job signieren',
    errors: {
      target_empty: 'Ein Ziel eintragen.',
      script_empty: 'Mindestens einen Befehl eintragen.',
      too_long: 'Ziel und Befehle zusammen sind zu lang.',
      not_ascii: 'Nur einfache ASCII-Zeichen passen in einen Job.',
      counter: 'Die Jobnummer muss 1 oder höher sein.',
      too_many_commands: 'Höchstens 8 Befehle pro Job.',
      time: 'Die Zeit liegt außerhalb des Bereichs.',
    },
    signed: 'Job {n}: {len} Bytes, Datentyp 0x{type}',
    blob: 'Signierter Job (Hex)',
    json: 'Als JSON (wie dmc_fleet.py sign --json)',
    sendTitle: '3. Über einen USB-Companion senden',
    sendIntro: 'Einen Companion anschließen, der den Fleet-Kanal in seiner Kanalliste hat. Die Platznummer dieses Kanals wählen; der Companion flutet den Job.',
    channelIdx: 'Kanalplatz auf dem Companion',
    send: 'Signieren und senden',
    sending: 'Sende...',
    sent: 'Job {n} gesendet.',
    sendError: 'Der Companion hat abgelehnt (Code {code}).',
    noAnswer: 'Keine Antwort vom Companion.',
    noSerial: 'Dieser Browser hat kein Web Serial; Chrome oder Edge verwenden, oder das Hex oben in einen anderen Sender kopieren.',
    verifyTitle: '4. Ein Ack prüfen',
    verifyIntro: 'Acks kommen als Nachrichten auf dem Fleet-Kanal zurück. Eines mit dem öffentlichen Schlüssel des Nodes einfügen, um zu prüfen, dass es wirklich von diesem Node kommt.',
    nodePub: 'Öffentlicher Schlüssel des Nodes (Hex)',
    ackLine: 'Ack-Zeile',
    verify: 'Prüfen',
    valid: 'Gültig: {c} {s} {r}',
    invalid: 'Ungültig: das Tag stimmt nicht.',
    mismatch: 'Ungültig: dieses Ack kommt von einem anderen Node (Schlüsselpräfix weicht ab).',
    notAck: 'Das ist keine Fleet-Ack-Zeile.',
    badNode: 'Nötig: der öffentliche Schlüssel des Nodes in 64 Hex-Zeichen.',
  },
})

const ACKS: FleetAckMode[] = ['none', 'errors', 'all']

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

/** Write one frame to a companion and wait up to 5 s for its answer. */
async function sendThroughCompanion(frame: Uint8Array): Promise<{ ok: boolean; code?: number } | null> {
  const port = await navigator.serial.requestPort()
  await port.open({ baudRate: 115200 })
  try {
    const writer = port.writable!.getWriter()
    await writer.write(frame)
    writer.releaseLock()
    const reader = port.readable!.getReader()
    let buf = new Uint8Array(0)
    const deadline = Date.now() + 5000
    try {
      while (Date.now() < deadline) {
        const chunk = await Promise.race([
          reader.read(),
          new Promise<{ value: undefined; done: true }>(r => setTimeout(() => r({ value: undefined, done: true }), deadline - Date.now())),
        ])
        if (chunk.value) {
          const next = new Uint8Array(buf.length + chunk.value.length)
          next.set(buf)
          next.set(chunk.value, buf.length)
          buf = next
          const answer = parseCompanionReply(buf)
          if (answer) return answer
        }
        if (chunk.done) break
      }
      return null
    } finally {
      await reader.cancel().catch(() => {})
      reader.releaseLock()
    }
  } finally {
    await port.close().catch(() => {})
  }
}

export default function FleetJobsPage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)

  const [seed, setSeed] = useState<Uint8Array | null>(null)
  const [pasted, setPasted] = useState('')
  const [keyError, setKeyError] = useState('')
  const key = useMemo(() => (seed ? describeKey(seed) : null), [seed])

  const [channel, setChannel] = useState('')
  const [target, setTarget] = useState('*')
  const [script, setScript] = useState('')
  const [ack, setAck] = useState<FleetAckMode>('none')
  const [done, setDone] = useState(false)
  const [strict, setStrict] = useState(false)
  const [expiresHours, setExpiresHours] = useState('72')
  const [runAt, setRunAt] = useState('')
  const [counter, setCounter] = useState('')
  const [signed, setSigned] = useState<{ counter: number; blob: Uint8Array } | null>(null)
  const [jobError, setJobError] = useState('')

  const [channelIdx, setChannelIdx] = useState('1')
  const [sendState, setSendState] = useState('')

  const [nodePub, setNodePub] = useState('')
  const [ackLine, setAckLine] = useState('')
  const [ackResult, setAckResult] = useState('')

  function applySeed(s: Uint8Array) {
    setSeed(s)
    setKeyError('')
    setSigned(null)
    setCounter(String(loadLastCounter(describeKey(s).keyId) + 1))
  }

  async function loadFile(f: File | undefined) {
    if (!f) return
    const s = parseSeed(await f.text())
    if (s) applySeed(s)
    else setKeyError(c.badKey)
  }

  const textBytes = new TextEncoder().encode(target).length + new TextEncoder().encode(script).length

  /** Sign the job in the form; null (with the reason shown) when it cannot be signed. */
  function sign(): { counter: number; blob: Uint8Array } | null {
    setSigned(null)
    if (!seed || !key) { setJobError(c.noKey); return null }
    const secret = channelSecret(channel)
    if (!secret) { setJobError(c.badChannel); return null }
    const n = Number(counter)
    const hours = Number(expiresHours || 0)
    const runAtSecs = runAt ? Math.trunc(new Date(runAt).getTime() / 1000) : 0
    const expires = jobExpiry(Math.trunc(Date.now() / 1000), runAtSecs, Number.isFinite(hours) ? hours : 0)
    const err: FleetJobError | null = validateJob(target, script, n, expires, runAtSecs)
    if (err) { setJobError((c.errors as Record<string, string>)[err]); return null }
    const blob = buildJob({ seed, channel: secret, counter: n, target, script, ack, done, strict, expires, runAt: runAtSecs })
    // Like dmc_fleet.py, the number is stored once the job is signed; the next one follows it.
    storeLastCounter(key.keyId, Math.max(loadLastCounter(key.keyId), n))
    setJobError('')
    const out = { counter: n, blob }
    setSigned(out)
    return out
  }

  async function signAndSend() {
    if (!('serial' in navigator)) { setSendState(c.noSerial); return }
    const job = sign()
    if (!job) return
    setSendState(c.sending)
    try {
      const answer = await sendThroughCompanion(companionSendFrame(Number(channelIdx) || 0, job.blob))
      if (!answer) setSendState(c.noAnswer)
      else if (answer.ok) {
        setSendState(c.sent.replace('{n}', String(job.counter)))
        setCounter(String(job.counter + 1))
      } else setSendState(c.sendError.replace('{code}', String(answer.code ?? '?')))
    } catch (e) {
      setSendState(e instanceof Error ? e.message : String(e))
    }
  }

  function checkAck() {
    if (!seed) { setAckResult(c.noKey); return }
    const pub = fromHex(nodePub)
    if (!pub || pub.length !== 32) { setAckResult(c.badNode); return }
    const r = verifyAck(seed, pub, ackLine)
    if (r.reason === 'not_ack') setAckResult(c.notAck)
    else if (r.reason === 'node_mismatch') setAckResult(c.mismatch)
    else setAckResult(r.valid ? c.valid.replace('{c}', r.counter).replace('{s}', r.status).replace('{r}', r.reply) : c.invalid)
  }

  const blobHex = signed ? toHex(signed.blob) : ''
  const json = signed ? JSON.stringify({ counter: signed.counter, data_type: FLEET_DATA_TYPE, blob: blobHex }) : ''

  return (
    <PageLayout className="fleet-jobs-page">
      <PageHead lead={c.lead} />

      <section className="panel">
        <div className="panel-legend"><span>{c.keyTitle}</span></div>
        <p className="field-hint">{c.keyIntro}</p>
        <div className="row">
          <button className="btn btn-primary" type="button" onClick={() => applySeed(generateSeed())}>{c.generate}</button>
          <label className="btn ml-5">
            {c.load}
            <input type="file" accept=".key,.txt,text/plain" hidden onChange={e => loadFile(e.target.files?.[0])} />
          </label>
        </div>
        <div className="field-group mt-5">
          <label htmlFor="fleet-paste">{c.paste}</label>
          <div className="filter-channel-add">
            <input
              id="fleet-paste" type="password" autoComplete="off" spellCheck={false}
              value={pasted} onChange={e => setPasted(e.target.value)}
            />
            <button
              className="btn" type="button"
              onClick={() => { const s = parseSeed(pasted); if (s) { applySeed(s); setPasted('') } else setKeyError(c.badKey) }}
            >
              {c.use}
            </button>
          </div>
        </div>
        {keyError && <p className="field-error" role="alert">{keyError}</p>}
        {key && seed && (
          <div className="mt-5" data-testid="fleet-key">
            <p><strong>{c.pubHex}:</strong> <code>{key.pubHex}</code> <CopyButton text={key.pubHex} /></p>
            <p><strong>{c.pubB64}:</strong> <code>{key.pubBase64}</code> <CopyButton text={key.pubBase64} /></p>
            <p><strong>{c.keyId}:</strong> <code>{key.keyId}</code></p>
            <button
              className="btn" type="button"
              onClick={() => download(`fleet-${key.keyId}.key`, seedFileContent(seed))}
            >
              {c.download}
            </button>
            <p className="field-hint mt-5">{c.enrol}</p>
            <pre className="code-block">{`fleet channel #my-fleet\nfleet key set 0 ${key.pubBase64} admin\nfleet maxlevel admin\nfleet tags nl-ut\nfleet on`}</pre>
            <p className="field-hint mt-5">{c.enrolLevel}</p>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-legend"><span>{c.jobTitle}</span></div>
        <div className="field-group">
          <label htmlFor="fleet-job-channel">{c.channel}</label>
          <input
            id="fleet-job-channel" type="password" autoComplete="off" spellCheck={false}
            value={channel} onChange={e => setChannel(e.target.value)}
          />
        </div>
        <div className="field-group mt-5">
          <label htmlFor="fleet-target">{c.target}</label>
          <input id="fleet-target" spellCheck={false} value={target} onChange={e => setTarget(e.target.value)} />
          <span className="field-hint">{c.targetHint}</span>
        </div>
        <div className="field-group mt-5">
          <label htmlFor="fleet-script">{c.script}</label>
          <input
            id="fleet-script" spellCheck={false} placeholder="set flood.max 48;set dc.gate on"
            value={script} onChange={e => setScript(e.target.value)}
          />
          <span className="field-hint" data-testid="fleet-bytes">
            {c.bytes.replace('{n}', String(textBytes)).replace('{max}', String(FLEET_TEXT_MAX))}
          </span>
        </div>
        <div className="field-row mt-5">
          <div className="field-group">
            <label htmlFor="fleet-ack">{c.ack}</label>
            <select id="fleet-ack" value={ack} onChange={e => setAck(e.target.value as FleetAckMode)}>
              {ACKS.map(a => <option key={a} value={a}>{(c.ackNames as Record<string, string>)[a]}</option>)}
            </select>
          </div>
          <div className="field-group">
            <label htmlFor="fleet-expires">{c.expires}</label>
            <input
              id="fleet-expires" type="number" min={0} step={1}
              value={expiresHours} onChange={e => setExpiresHours(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label htmlFor="fleet-runat">{c.runAt}</label>
            <input id="fleet-runat" type="datetime-local" value={runAt} onChange={e => setRunAt(e.target.value)} />
          </div>
        </div>
        <label className="check-row mt-5">
          <input type="checkbox" checked={done} onChange={e => setDone(e.target.checked)} />
          {c.done}
        </label>
        <label className="check-row">
          <input type="checkbox" checked={strict} onChange={e => setStrict(e.target.checked)} />
          {c.strict}
        </label>
        <div className="field-group mt-5">
          <label htmlFor="fleet-counter">{c.counter}</label>
          <input
            id="fleet-counter" type="number" min={1} step={1}
            value={counter} onChange={e => setCounter(e.target.value)}
          />
          <span className="field-hint">{c.counterHint}</span>
        </div>
        <button className="btn btn-primary mt-5" type="button" onClick={() => sign()}>{c.sign}</button>
        {jobError && <p className="field-error" role="alert">{jobError}</p>}
        {signed && (
          <div className="mt-5" data-testid="fleet-signed">
            <p>
              {c.signed.replace('{n}', String(signed.counter)).replace('{len}', String(signed.blob.length))
                .replace('{type}', FLEET_DATA_TYPE.toString(16).toUpperCase())}
            </p>
            <p><strong>{c.blob}:</strong> <CopyButton text={blobHex} /></p>
            <pre className="code-block" data-testid="fleet-blob">{blobHex}</pre>
            <p><strong>{c.json}:</strong> <CopyButton text={json} /></p>
            <pre className="code-block">{json}</pre>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-legend"><span>{c.sendTitle}</span></div>
        <p className="field-hint">{c.sendIntro}</p>
        <div className="filter-channel-add">
          <label htmlFor="fleet-idx">{c.channelIdx}</label>
          <input
            id="fleet-idx" type="number" min={0} max={255}
            value={channelIdx} onChange={e => setChannelIdx(e.target.value)}
          />
          <button className="btn" type="button" onClick={signAndSend}>{c.send}</button>
        </div>
        {sendState && <p className="field-hint" role="status">{sendState}</p>}
      </section>

      <section className="panel">
        <div className="panel-legend"><span>{c.verifyTitle}</span></div>
        <p className="field-hint">{c.verifyIntro}</p>
        <div className="field-group">
          <label htmlFor="fleet-node">{c.nodePub}</label>
          <input id="fleet-node" spellCheck={false} value={nodePub} onChange={e => setNodePub(e.target.value)} />
        </div>
        <div className="field-group mt-5">
          <label htmlFor="fleet-ackline">{c.ackLine}</label>
          <input
            id="fleet-ackline" spellCheck={false} placeholder="Node A: #7 ok a1b2c3 9f8e7d6c OK"
            value={ackLine} onChange={e => setAckLine(e.target.value)}
          />
        </div>
        <button className="btn mt-5" type="button" onClick={checkAck}>{c.verify}</button>
        {ackResult && <p className="field-hint" role="status" data-testid="fleet-ack-result">{ackResult}</p>}
      </section>
    </PageLayout>
  )
}
