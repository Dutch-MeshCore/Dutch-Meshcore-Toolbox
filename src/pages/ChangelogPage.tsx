import { useState, type ReactNode } from 'react'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'
import OnThisPage from '../components/page/OnThisPage'
import { useQueryParam } from '../hooks/useQueryParam'
import { useChannelParam } from '../hooks/useChannelParam'
import ChannelToggle from '../components/ui/ChannelToggle'
import type { ChannelFilter } from '../utils/flasherUtils'

// Firmware docs live in the MeshCore repo. This points at the published observer
// branch; update the ref here if/when dmc-observer-dev is renamed.
const FW_REPO = 'https://github.com/Dutch-MeshCore/MeshCore'
const FW_REF = 'dmc-observer-dev'
const DOCS = {
  brokerFilter: `${FW_REPO}/blob/${FW_REF}/docs/mqtt_broker_filter_reference.md`,
  neighbours: `${FW_REPO}/blob/${FW_REF}/docs/neighbour_discovery_reference.md`,
  packetFilter: `${FW_REPO}/blob/${FW_REF}/docs/packet_filter_reference.md`,
  cli: `${FW_REPO}/blob/${FW_REF}/docs/cli_commands.md`,
  mqttImpl: `${FW_REPO}/blob/${FW_REF}/MQTT_IMPLEMENTATION.md`,
  compObs: `${FW_REPO}/blob/${FW_REF}/MQTT_IMPLEMENTATION.md#companion-observer`,
  companionFilter: `${FW_REPO}/blob/${FW_REF}/docs/companion_filter_reference.md`,
  echo: `${FW_REPO}/blob/dmc-dev/docs/companion_filter_reference.md#echoes`,
  branch: `${FW_REPO}/tree/${FW_REF}`,
  fleet: `${FW_REPO}/blob/${FW_REF}/docs/fleet_reference.md`,
  rxps: `${FW_REPO}/blob/${FW_REF}/docs/rx_power_save.md`,
}

function Doc({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
}

interface Entry {
  version: string
  date: string
  title?: string
  items: ReactNode[]
}

type LangKey = 'en' | 'nl' | 'de'

const content: Record<LangKey, { firmware: Entry[]; toolbox: Entry[] }> = {
  en: {
    firmware: [
      {
        version: 'v1.19.0.1 · dev',
        date: '2027-01-02',
        title: 'Companion: hide repeated messages',
        items: [
          <><strong><code>filter echo &lt;minutes&gt;</code></strong> hides a channel message when the same sender and text were already shown on that channel in the last so many minutes. It is meant for recordings of old messages that somebody sends again. Off by default, in the dev builds of every DMC companion from January 2027: the DMC Companion, the one with a web page (a field on the page itself) and the DMC Companion Observer. Meshcomod (EV Fork) has it from pre13. <Doc href={DOCS.echo}>Echoes</Doc></>,
          <><strong>It helps only you, not the mesh</strong>: the messages are still sent and relayed, and use just as much airtime.</>,
          <><strong>You can miss real messages</strong>: it also hides what people send again on purpose, about 41% of those with a time of 60 minutes.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-31',
        title: 'MQTT Observer: frequency error of each packet',
        items: [
          <><strong>Frequency error</strong> in the packet messages (<code>freq_error</code>): how far beside the frequency of your node each packet was sent, in Hz. Radios with an SX1262, SX1268, LLCC68 or SX1276 measure it.</>,
          <>By default only the DutchMeshCore brokers and the EU analyzer get it. For every other broker you choose it yourself: <code>set mqttN.freqerror on</code>, or <strong>Frequency error</strong> at that broker on the settings page. <code>off</code> turns it off, also for our own brokers. <Doc href={DOCS.mqttImpl}>MQTT messages</Doc></>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-27',
        title: 'MQTT Observer: new settings page and a Neighbours tab',
        items: [
          <><strong>Neighbours tab</strong> on the settings page (WebConfig) of the MQTT observer: the repeaters your node heard directly, in a list and on a map, with name, distance, direction, signal and when they were last heard. The map also works without internet. Distances and the map need a position on your node, and a neighbour is on the map when its advert has one. The list starts empty after a restart.</>,
          <>The settings page has the DMC look, in light and dark. Fields you changed but did not save yet get an amber bar.</>,
          <><strong>Open the page by the IP address of the node</strong>, or by a local name that ends in <code>.local</code>, <code>.lan</code> or <code>.home</code>. The node only accepts changes from its own page. Behind a reverse proxy, let the proxy send the IP address of the node as <code>Host</code> and remove the <code>Origin</code> header.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-27',
        title: 'Login on the update page',
        items: [
          <>On ESP32 boards the page of <code>start ota</code> asks for a login: user <code>admin</code> and the node's admin password. This also counts for uploads with a script. Without an admin password the page stays closed; set one with <code>password &lt;new password&gt;</code>.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-27',
        title: 'Owner info always gets an answer',
        items: [
          <>An app gets the firmware version, node name and owner info of a repeater in one answer of at most 163 bytes. With a long name and a long owner info that did not fit: no answer came, and it could make the repeater unstable. Now the end of the owner info is left out of the answer. <code>get owner.info</code> still shows the whole text.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-26',
        title: 'Made-up hops',
        items: [
          <><strong>Made-up hops</strong> (<code>filter forged add &lt;hash,hash,...&gt;</code>, <code>remove</code>, <code>list [from]</code>, <code>clear</code>, <code>run &lt;2-8&gt;</code>): a channel flood whose first 3 hops are all on your list is not relayed. Meant for the spam generator that puts hops it never took in front of its path. The list is empty until you fill it, and holds up to 128 hashes of 2 or 3 bytes. Drops in <code>filter stats forged</code>. Not on STM32 boards.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-26',
        title: 'Airtime per neighbour',
        items: [
          <><strong>Airtime per neighbour</strong> (<code>filter air</code>, <code>filter air clear</code>): how much of the past hour each neighbour was transmitting, busiest first. It always runs. Told apart by the first 2 bytes of the hash, so floods with 1-byte hops are not counted.</>,
          <><strong>Optional airtime gate</strong> (<code>filter air gate on|off</code>, <code>filter air limit &lt;1-100|auto&gt;</code>), off by default: a neighbour that reaches the limit gets its channel messages, channel data and adverts no longer relayed until it drops below it again. <code>auto</code> is the legal limit, 10% on 869.4-869.65 MHz. Direct messages, logins and channels on an active whitelist still pass. Drops in <code>filter stats air gate</code>. Not on STM32 boards.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-18',
        title: 'Repeater packet filter',
        items: [
          <>The toolbox only asks for these settings, and only sends them, when the firmware lists them in <code>filter stats</code> or in the groups of <code>filter help</code>.</>,
          <><strong>Un-scoped hop limits</strong> (<code>filter hops unscoped &lt;type&gt; &lt;0-64|off&gt;</code>): a second hop limit per type for un-scoped floods only. Drops in <code>filter stats unscoped</code>.</>,
          <><strong>Multipart check</strong> (<code>filter multipart on|off</code>) and <strong>advert time check</strong> (<code>filter advert time on|off|&lt;minutes&gt;</code>): MULTIPART must meet its carried type's hop limits; replayed and future-stamped adverts are dropped. The second line of <code>filter stats advert</code> shows the advert time drops.</>,
          <><strong>Per-flow limits</strong> (<code>filter flow on|off|clear</code>, <code>filter flow &lt;req|conv|group|anon&gt; &lt;burst&gt; &lt;secs&gt;</code>, <code>filter flow direct on|off</code>, <code>filter flow acl &lt;1-16&gt;</code>): a token bucket per conversation, ahead of the per-type rate limits. Drops in <code>filter stats flow</code>.</>,
          <><strong>Daily limit for unlisted channels</strong> (<code>filter whitelist limit &lt;1-9999&gt;|off</code>, <code>filter whitelist limit hour &lt;0-23&gt;</code>, <code>list</code>, <code>reset</code>): with the whitelist on, a channel not on it may still send this many group packets a day; one that goes over stays blocked until the day after the next check. Counted per hash byte. A second line of <code>filter stats whitelist</code> shows it.</>,
          <><strong>First hops only</strong> (<code>filter path first &lt;1-3&gt;|off</code>): match the blocked path prefixes against the first hops of the path, where a packet entered the mesh, instead of every hop. The repeater's path list now holds 16 prefixes instead of 8.</>,
          <><strong>Full-key rules</strong> (<code>filter key add &lt;hex 8-16&gt; [secs]</code>, <code>remove</code>, <code>list [from]</code>, <code>clear</code>): block or throttle the adverts and logins of one node by its full public key, up to 16 rules. Checked before every other rule, also for direct-routed logins. Drops in <code>filter stats key</code>.</>,
          <><strong>Login sweep and dead targets</strong> (<code>filter flow sweep &lt;1-8&gt; &lt;minutes&gt;|off</code>, <code>filter flow dead &lt;1-50&gt; &lt;minutes&gt;|off</code>): one key may log in to only so many nodes per window, and a flooded request flow that gets no reply is held to one request per period. Drops in <code>filter stats sweep</code> and <code>filter stats dead</code>.</>,
          <><strong>STM32 repeaters</strong> (wio-e5, wio-e5-mini, RAK3x72, Tiny Relay, Nucleo WL55JC) fit in 256 KB flash again with a lite filter: it leaves out the per-flow limits (with sweep and dead), whitelist, advert time check, un-scoped hop limits, multipart check, watch list, allow exceptions, first hops and full-key rules. Those commands answer <code>&lt;name&gt; not supported on this board</code> and are missing from <code>filter help</code>; the message age limit stays.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-18',
        title: 'Repeater',
        items: [
          <><strong>Packet filter: loop check</strong> (<code>filter loop on|off</code>, off by default): a relayed flood whose 2- or 3-byte path holds the same repeater hash twice went round a loop of repeaters and is dropped. Unlike <code>set loop.detect</code> it catches a loop between any repeaters, not just this one. Drops per packet type in <code>filter stats loop</code>. <Doc href={DOCS.packetFilter}>Packet filter reference</Doc></>,
          <><strong>Packet filter: channel whitelist</strong> (<code>filter whitelist on|off|list|add [hash] &lt;#name|Public|hex byte&gt;|remove &lt;name&gt;</code>): when on and not empty, only group text and group data on listed channels are relayed; Public too only when listed. A private channel is listed by its hash byte (<code>5A</code> or <code>0x5a</code>). Up to 16 channels; drops in <code>filter stats whitelist</code>.</>,
          <>The <code>filter channel</code> block list now also drops group data (GRP_DATA) on a blocked channel, not only group text.</>,
          <>On boards with a LoRa FEM, <code>set radio.fem.rxgain on|off</code> now restarts the noise floor estimate, so the repeater does not keep the floor it measured at the old gain. Room servers, sensors and companions on FEM boards do the same.</>,
          <>Not yet tested on hardware.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-12',
        title: 'Repeater, PacketLog & MQTT Observer',
        items: [
          <><strong><code>dc.gate</code> defaults are now threshold 5% and hysteresis 2</strong> (were 35 and 10), so inter-region floods are shed well before the hourly airtime runs low. Nodes that stored 35 keep it. The gate stays off by default.</>,
          <><strong>Coming from a build before 19 October 2026? Run <code>set dc.gate.hyst 2</code></strong>, also if you only turn <code>dc.gate</code> on later. The old hysteresis of 10 is kept, and with the new threshold of 5 gated regions would never re-open. New nodes are not affected.</>,
          <><strong>Packet filter</strong>: <code>\s</code> in a sender or text pattern matches a space, tab or line break, also on companions. <code>filter sender add .&#123;0,64&#125;\s</code> blocks names ending in a space. It used to mean a plain <code>s</code>.</>,
          <>Packet filter on repeater and companion dev builds: a blocked path prefix longer than 2 hex digits no longer drops 1-byte path traffic. Add the 2-digit prefix too if you want that. PacketLog and MQTT Observer already did this.</>,
          <>Not yet tested on hardware.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-05',
        title: 'MQTT Observer',
        items: [
          <>Caught up with <Doc href="https://github.com/agessaman/MeshCore/tree/observer-firmware">agessaman observer-firmware</Doc>, which the DMC observer is a fork of. On boards with PSRAM <strong>all 6 MQTT slots</strong> can now be active at a time (was 5), after a 25-hour soak test on a Heltec V4. Without PSRAM it stays 2.</>,
          <>Web config portal: a new admin password that the firmware refuses (the same as the guest or read-only password) now shows an error instead of OK, and <code>get ro.password</code> is masked there like the other passwords.</>,
          <>Not yet tested on hardware.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-04',
        title: 'Repeater & PacketLog',
        items: [
          <><strong>Mesh clock sync</strong> (<code>clock mesh</code>, off by default): a repeater without GPS, NTP or a backed-up clock sets its clock from the timestamps in signed adverts once a quorum of distinct nodes agrees (<code>quorum</code> 3-16, <code>window</code> 10-3600 s, <code>timeout</code> 10-1440 min). A clock that was already set, set by an admin or by GPS is never overridden: the status shows <code>standby</code>. A mesh-synced clock is plausible, not authoritative. <Doc href={DOCS.cli}>CLI commands</Doc>.</>,
          <><strong>Packet filter</strong>: the per-origin advert window now uses a fixed 4 KB Bloom cache sized for 2048 origins per window (<code>cache N/2048</code>) and never misses a repeat. New: <strong>private watch channels</strong> by key (<code>filter watch add &lt;name&gt; &lt;32|64 hex&gt;</code>; the key is never shown again), <strong>allow exceptions</strong> that let a sender past the sender and text rules (<code>filter allow add|remove|list</code>), a <strong>minimum SNR</strong> for relaying a flood (<code>filter snr &lt;dB&gt;|off</code>, quarter-dB steps), and a <strong>pattern syntax</strong> for sender and text rules (<code>[a-z]</code>, <code>x&#123;n,m&#125;</code>, <code>.&#123;n,m&#125;</code>, <code>a|b</code>, <code>$</code>, <code>\c</code>). New stats topics <code>allow</code> and <code>snr</code>. <Doc href={DOCS.packetFilter}>Packet filter reference</Doc>.</>,
          <><strong>Receive power save</strong> (<code>set radio.rxps off|1|2|3</code>): on SX1262, SX1268 and LLCC68 the radio sleeps between listen windows sized so a preamble is always caught. <code>set cpu.freq default|80|160|240</code> sets the ESP32 clock. Other boards reply <code>unsupported</code>. <Doc href={DOCS.rxps}>RX power save</Doc>.</>,
          <><strong>Second preset</strong> (<code>radio2</code>, off by default): a repeater with one LoRa chip visits a second preset in short scheduled windows to listen there and, by policy, carry adverts and group channels between the two networks. DMs, ACKs, paths and traces never cross. It is not a bridge: with one radio it hears the second preset only during its windows (about 5% of the time), so adverts usually get across but one-off channel messages mostly do not. The home preset is not heard during a window, so not for a backbone hop.</>,
          <><strong>Fleet jobs</strong> (<code>fleet</code>, off by default): one Ed25519-signed message on a private fleet channel runs a short CLI script on many enrolled repeaters at once, chosen by tags, with per-key levels, replay protection and optional acks. <Doc href={DOCS.fleet}>Fleet reference</Doc>.</>,
          <><strong>Battery gate</strong> (<code>set bat.gate on</code>, off by default): below the cut-off voltage (default 3400 mV) the repeater stops relaying other nodes' traffic but stays reachable, and resumes at the resume voltage (default 3600 mV). Fleet acks are not sent while it is suspended.</>,
          <>USB Setup in this toolbox has a panel for each of these. Not yet tested on hardware.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-04',
        title: 'MQTT Observer',
        items: [
          <>All repeater features of 4 December, published over MQTT. The <code>filter</code> topic gains <code>totals.snr</code>, <code>totals.allow</code>, <code>snr.min_db</code>, <code>allow[]</code>, <code>watch_private[]</code> (names only, never the key) and <code>clock_mesh</code>, <code>radio2</code>, <code>fleet</code> and <code>battery_gate</code> blocks. The <code>config</code> topic gains <code>radio.rxps</code>, <code>power.cpu_freq</code>/<code>cpu_mhz</code>, <code>clock_mesh</code>, <code>radio2</code>, <code>fleet.enabled</code> and <code>battery_gate</code>; fleet keys and the channel secret are never published. <Doc href={DOCS.packetFilter}>Packet filter reference</Doc>.</>,
          <>SNMP: the battery gate under <code>.11.1</code>-<code>.11.7</code> (repeater only).</>,
          <>Observer builds refuse <code>cpu.freq 80</code>: WiFi, TLS and the web config need 160 MHz or more. Once an NTP server has answered, mesh clock sync stands down (<code>standby (NTP)</code>).</>,
          <>Not yet tested on hardware.</>,
        ],
      },
      {
        version: 'v1.19.0',
        date: '2026-12-04',
        title: 'All DMC branches',
        items: [
          <>Stable release on upstream MeshCore <strong>v1.19.0</strong>: Repeater, PacketLog Repeater, MQTT Repeater, MQTT Room Server and Companion Filter. Companion Observer v1.19.0 is a pre-release. In the Flasher they show as <strong>1.19.0 (stable)</strong>.</>,
          <>Boards: Repeater and PacketLog 103 each, MQTT Repeater and MQTT Room Server 35 each, Companion Filter 115, Companion Observer 5.</>,
          <>It contains the dev changes of 1 to 3 December: upstream v1.19.0 (read-only password, the companion's GPS and display commands, Heltec MeshPocket V2), the packet filter matching blocked channels by key with its fixes, and the <strong>nRF52 hardware watchdog</strong> that the 3 December dev builds missed. The MQTT builds also have the observer changes of 1 and 3 December: the pull OTA address check, <code>radio.watchdog</code> on room servers, the <code>timezone.offset</code> fix and the catch-up with agessaman observer-firmware.</>,
          <>Not in this release: the dev features of 4 December (mesh clock sync, the packet filter additions, receive power save, second preset, fleet jobs, battery gate). They stay on the dev channel for now.</>,
          <>Companion Filter: the receive filter is off until <code>filter on</code>. Coming from Meshcomod, flash the App update rather than the Full flash, so the settings are kept.</>,
          <>Releases: <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-v1.19.0">Repeater</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-packetlog-v1.19.0">PacketLog</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-mqtt-v1.19.0">Repeater MQTT</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-room-server-mqtt-v1.19.0">Room Server MQTT</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-companion-v1.19.0">Companion Filter</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-companion-observer-v1.19.0">Companion Observer</Doc>.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-03',
        title: 'All DMC branches',
        items: [
          <>Merged upstream MeshCore <strong>v1.19.0</strong> into <code>dmc-dev</code>, <code>dmc-observer-dev</code> and <code>dmc-dev-packetlog</code>. The rolling dev builds have been rebuilt on it and show as <strong>1.19.0.1-dev</strong> in the Flasher. <Doc href="https://blog.meshcore.io/2026/12/03/release-1-19-0">Upstream release notes</Doc>.</>,
          <>New from upstream: a <strong>read-only password</strong> for repeaters and sensors (<code>set ro.password</code>; with no value it clears the password). Guest and read-only logins are never saved and cannot push saved logins out of the list, and the admin, guest and read-only passwords must all differ. Sensors now also honour <code>guest.password</code>.</>,
          <>Also from upstream: the companion CLI gains the GPS commands, <code>adc.multiplier</code>, <code>ble.name</code>, <code>buzzer</code> and the <code>ui.*</code> display settings. New board: <strong>Heltec MeshPocket V2</strong> in the repeater, PacketLog and companion filter builds.</>,
          <>nRF52 companions and repeaters get a <strong>hardware watchdog</strong>: a node that hangs for 30 seconds resets itself instead of waiting for someone to press reset. A companion that hangs on a damaged <code>/adv_blobs</code> file recreates it; if that hangs again, it skips the file until a full power loss, so only sharing and exporting a contact's stored advert stops working. Merged on 3 December, after the dev builds of that day: it comes with the next dev build.</>,
          <>Not yet tested on hardware.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-03',
        title: 'MQTT Observer',
        items: [
          <>Caught up with agessaman observer-firmware. Telemetry subscriptions are hardened: a short record can no longer read or write past its buffer, humidity is decoded at the right size (it shifted every value after it), and the 60-second sensor read no longer pauses when the clock is set back.</>,
          <>The web config portal meets WCAG AA contrast in dark and light mode, with hint text at 12 px at least. ThinkNode M7: without an Ethernet cable the boot now falls back to WiFi after 0.75 s instead of 8 s.</>,
          <>Two new broker presets (44 in total).</>,
          <><strong>Fix:</strong> <code>set timezone.offset</code> stored 0 for a negative value such as <code>-5</code>, and turned 268 into 12. It now takes whole hours from -12 to +14 with an optional sign; other input gets an error and leaves the setting alone.</>,
          <>The CLI docs give the right T-Beam 1W fan defaults: <code>fan.lo</code> 30 and <code>fan.hi</code> 36 °C (they said 45 and 60). <Doc href={DOCS.cli}>CLI commands</Doc>.</>,
          <>Not yet tested on hardware.</>,
        ],
      },
      {
        version: 'v1.18.0.1 · dev',
        date: '2026-12-01',
        title: 'Packet filter',
        items: [
          <><strong>Blocked channels match by key</strong>: <code>filter channel add</code> compared only the one-byte channel hash, so every entry also dropped about 1 in 256 unrelated channels. It now also checks the channel key. Entries saved by older firmware get this after the update. <code>filter channel add hash &lt;name&gt;</code> keeps the old match; <code>filter channel list</code> marks those entries, e.g. <code>#test (5c hash)</code>. <Doc href={DOCS.packetFilter}>Packet filter reference</Doc>.</>,
          <><strong>Fix:</strong> the malformed scan no longer drops private channels whose hash byte happens to equal that of Public.</>,
          <><strong>Fix:</strong> group text is rate-limited last, so traffic that the channel list, the age limit or the rules already drop no longer uses up the budget of the other channels.</>,
          <><strong>Fix:</strong> <code>filter hops</code>, <code>rate</code> and <code>hash</code> refuse out-of-range numbers instead of wrapping them (<code>filter hops 3 300</code> stored 44), and <code>filter malformed</code> answers a wrong argument.</>,
          <><strong>Fix:</strong> channel names over 31 characters are refused. They were cut off before; a name that was stored cut off stays that way, so remove it and add the right one.</>,
          <>The statistics replies (<code>filter stats channel|path|sender|text</code>, <code>filter count</code>) put a space after each comma. The companion filter shares this.</>,
          <>Not yet tested on hardware.</>,
        ],
      },
      {
        version: 'v1.18.0.1 · dev',
        date: '2026-12-01',
        title: 'MQTT Observer',
        items: [
          <><strong>Pull OTA</strong> only accepts an image from the same server, over https and under the firmware path of its own channel. Anything else answers <code>ERR: manifest file URL not allowed</code>. A custom <code>OTA_MANIFEST_BASE_URL</code> has to end in <code>/v</code> with its images under the sibling <code>/fw/</code>.</>,
          <><strong>Fix:</strong> <code>set radio.watchdog</code> now works on room servers; it replied OK but stayed at 5 minutes. <strong>A value set there earlier takes effect after the update</strong>, including <code>0</code> (off).</>,
          <>The troubleshooting guide explains WiFi disconnect reason 2 (<code>auth expired</code>): try <code>set wifi.txpower 20</code>. <Doc href={DOCS.mqttImpl}>MQTT implementation guide</Doc>.</>,
          <>Not yet tested on hardware.</>,
        ],
      },
      {
        version: 'v1.18.0.1',
        date: '2026-11-23',
        title: 'All DMC branches',
        items: [
          <>Pre-release of all six DMC sets: Repeater, PacketLog Repeater, MQTT Repeater, MQTT Room Server, Companion Filter and Companion Observer. LilyGo T3 STM32 boards are left out: the firmware no longer fits.</>,
          <>Boards: Repeater and PacketLog 102 each, MQTT Repeater and MQTT Room Server 35 each, Companion Filter 114, Companion Observer 5. It contains the dev-channel changes listed below.</>,
          <>Merged upstream MeshCore <code>dev</code>: the screen code of companions, repeaters and room servers was reorganised, repeaters can push sensor telemetry, and RAK boards sync the clock from an I2C GPS.</>,
          <>Releases: <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-v1.18.0.1">Repeater</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-packetlog-v1.18.0.1">PacketLog</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-mqtt-v1.18.0.1">Repeater MQTT</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-room-server-mqtt-v1.18.0.1">Room Server MQTT</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-companion-v1.18.0.1">Companion Filter</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-companion-observer-v1.18.0.1">Companion Observer</Doc>.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-22',
        title: 'Companion Observer (new)',
        items: [
          <>New <strong>Companion Observer</strong> firmware: a WiFi companion radio and an MQTT observer in one image. The MeshCore app connects over WiFi (TCP port 5000) while heard packets go to the MQTT brokers. Boards: Heltec V3, Heltec V4, Heltec V4 expansion kit, Xiao S3 WIO and Waveshare S3 LR1121 (<code>*_companion_observer_wifi</code>). <Doc href={DOCS.compObs}>Companion Observer guide</Doc>.</>,
          <>Set it up with the same commands as the repeater observer (<code>set wifi.ssid</code>, <code>set mqtt1.preset</code>, <code>set mqtt.iata</code>, ...) from the USB serial console, the app's command line or remote admin. It shares <code>/mqtt.json</code> and the node identity with the repeater observer, so reflashing either way keeps brokers, WiFi, IATA and public key. After the companion has saved its settings, a repeater flashed back starts with its own settings at build defaults, <strong>including the admin password</strong>: set it again.</>,
          <>Includes the DMC <strong>receive filter</strong> (<code>filter ...</code>). It only changes what the app shows and what is repeated; the observer still uploads every heard packet. <Doc href={DOCS.companionFilter}>Companion filter reference</Doc>.</>,
          <>Not included: pull OTA, SNMP, the web portal, fault alerts, MQTT self-heal and neighbour publishing. Heltec V3 (no PSRAM) is limited to 150 contacts and 2 MQTT slots; PSRAM boards keep 350 contacts.</>,
          <>Builds report <code>vX.Y.Z[-dev]-dutchmeshcore.nl-comp-obs-&lt;hash&gt;</code>. Releases: the rolling <code>dmc-companion-observer-dev</code> and <code>dmc-companion-observer-vX.Y.Z</code>, flashed from the new <strong>DutchMeshCore Companion Observer Firmware</strong> group in the Flasher once the first one is built. <strong>Not yet tested on hardware.</strong></>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-22',
        title: 'MQTT Observer',
        items: [
          <>Caught up with agessaman observer-firmware. New opt-in <strong>self-heal</strong> (<code>set mqtt.selfheal on</code>): when MQTT is stuck in a state only a reboot clears, the node sends an alert and reboots a minute later, waiting longer after each self-heal reboot. <code>get mqtt.selfheal</code> shows the last cause.</>,
          <><strong>Crash reports</strong>: after a panic, <code>get crash</code> shows the faulting task and backtrace from the flash core dump, and the next published MQTT status message carries it once; <code>clear crash</code> erases it. Status messages also report <code>heap_min</code> and <code>reset_reason</code>, and <code>get mqtt.stacks</code> shows the free stack per MQTT task.</>,
          <>ESP32-S3 observers without PSRAM use a smaller TLS send buffer (4 KiB instead of 16), about 12 KiB less internal RAM per broker.</>,
          <>New <code>set mqtt.breaker.interval</code> (10-30 min, default 30): how often a slot that gave up reconnecting tries its broker again.</>,
          <>Neighbour publishing: the new default <code>mqtt.neighbors auto</code> sends the table only to slots whose preset asks for it, and <code>set mqttN.neighbors auto|on|off</code> overrides that per slot. Nodes that never changed the setting, or had it off, move to <code>auto</code>.</>,
          <>WiFi joins the strongest access point when several share the SSID, DNS lookups now run on the lwIP thread, and the web portal can bind port 80 again right after a stop. New broker presets <code>comchan</code> and <code>virginiamesh</code> (42 in total). <Doc href={DOCS.mqttImpl}>MQTT implementation guide</Doc>.</>,
          <><strong>Fix:</strong> on companion builds from the observer branch, companion filter rules in <code>/cfilter.json</code> were lost on reboot because the stricter JSON parser rejected their all-digit keys. Fixed.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-15',
        title: 'All DMC branches',
        items: [
          <>Merged upstream MeshCore <code>dev</code> for two security fixes: a remote CLI command (such as a prefixed <code>regions</code> query) could write past the reply buffer and crash a repeater, room server or sensor, and the MicroNMEA GPS parser could read past its buffer.</>,
          <>Also from upstream: reworked GPS handling (update period, fence, first-fix timeout), mDNS, a companion crash guard and the CC310 mutex workaround.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-04',
        title: 'All DMC branches',
        items: [
          <><code>filter age</code> now also drops messages stamped too far in the <strong>future</strong>, with the same limit in both directions: with <code>filter age 60</code>, anything more than an hour behind or ahead of the clock is dropped. Spam stamped days ahead got through before. Applies to the repeater filter and the companion filter. A sender whose clock runs ahead by more than the limit is now dropped too.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-01',
        title: 'All DMC branches',
        items: [
          <>ESPAsyncWebServer updated to 3.11.2 for two multipart-parser vulnerabilities (CVE-2026-54571, CVE-2026-62966) on the web OTA upload path (<code>start ota</code>).</>,
          <>Observer: <strong>IPv6</strong> on the WiFi station. MQTT connects over IPv6 first and falls back to IPv4 for 15 min after two failed connects. <code>set wifi.ipv6 on|off</code> (default on); <code>get link.status</code> shows the IPv6 address. DNS still comes from DHCPv4. Not yet tested on an IPv6 network.</>,
          <>Observer: caught up with agessaman observer-firmware: <code>set wifi.txpower 2-20|default</code> (WiFi TX power cap), a per-slot region code with <code>set mqttN.iata</code>, and the presets <code>sacmesh</code> and <code>upstatemesh</code>.</>,
          <>Observer <strong>fix</strong>: <code>set mqttN.extras</code> is now really kept after a reboot (the 2026-10-19 fix missed it). Choices made before this build were never saved, so set them again.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-10-19',
        title: 'All DMC branches',
        items: [
          <><strong><code>dc.gate</code> now measures the true TX duty cycle</strong>: the share of wall-clock time the repeater spent transmitting over the last 60 seconds, not a share of the duty-cycle budget. The default threshold drops from 70 to <strong>35</strong> (hysteresis stays 10, so regions re-open below 25%). <strong>After the update the threshold starts at 35</strong>: a value set on an earlier build was a budget percentage and is not carried over, so check <code>get dc.gate.thresh</code> if you had changed it. On a 1% sub-band, 10-15 is a better threshold.</>,
          <>Floods with transport code 0 now obey <code>region denyf *</code>, <code>flood.max.unscoped</code> and <code>dc.gate</code>, just like unscoped floods. Before, a modified client could use code 0 to get past them.</>,
          <><strong>Packet filter</strong>: <code>filter on</code> now applies the default rate limits right away on a repeater that never saved filter settings, and <code>filter reset</code> now also resets the active limits.</>,
          <><strong>SenseCAP Solar P1-Pro</strong> (repeater, room server, companion): the GPS is turned on once by default, also after an OTA update; a later <code>gps off</code> is kept. Not on the MQTT observer branch.</>,
          <>Observer: <code>set mqtt.config</code>, <code>mqtt.filter.interval</code> and <code>mqttN.extras</code> are now kept after a reboot.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-10-15',
        title: 'All DMC branches',
        items: [
          <>Merged upstream MeshCore <strong>v1.18.0</strong> into <code>dmc-dev</code>, <code>dmc-observer-dev</code> and <code>dmc-dev-packetlog</code>. The rolling dev builds have been rebuilt on it and show as <strong>1.18.0-dev</strong> in the Flasher. <Doc href="https://blog.meshcore.io/2026/10/15/release-1-18-0">Upstream release notes</Doc>.</>,
          <>New upstream commands <code>power</code> (battery and power-source state) and <code>gps diag</code>.</>,
          <><strong>RAK3112</strong> fixes: octal PSRAM enabled, battery voltage reading corrected, Heltec V3 pin leftovers removed.</>,
          <>Observer: caught up with agessaman observer-firmware. <strong>ThinkNode M7</strong> now prefers its onboard Ethernet with WiFi fallback (<code>get link.status</code> / <code>link.diag</code> / <code>link.dns</code>), new <code>set mqtt.advert.verify on|off</code> to skip adverts with a bad signature, <code>stop ota</code> to end an idle manual-OTA session, stricter NTP reply validation, and three new broker presets (<code>ntxmesh</code>, <code>bsmesh</code>, <code>marwoj</code>).</>,
          <><code>ota branch</code> now reports the channels as <strong>prod</strong> / <strong>beta</strong>; <code>stable</code> and <code>dev</code> keep working as aliases. T-Beam 1W builds gain fan control (<code>get fan</code>, <code>set fan on|off|auto</code>, <code>fan.lo</code> / <code>fan.hi</code>).</>,
          <>PacketLog: serial packet logging enabled on the Waveshare S3 LR1121 repeater and room server.</>,
        ],
      },
      {
        version: 'v1.17.1-dev · Repeater & PacketLog',
        date: '2026-10-14',
        title: 'Repeater (dev channel)',
        items: [
          <>New rolling <strong>dev pre-releases</strong> for the plain DMC repeater and the PacketLog builds, next to the MQTT observer dev channel. Flash the <strong>1.17.1-dev</strong> builds from the DutchMeshCore Firmware and PacketLog groups in the Flasher. <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-dev">Release: dmc-repeater-dev</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-packetlog-dev">dmc-repeater-packetlog-dev</Doc>.</>,
          <>Dev builds report their version as <code>v1.17.1-dev-dutchmeshcore.nl-&lt;hash&gt;</code> (new <code>DMC_CHANNEL</code> build marker); stable builds are unchanged.</>,
          <><strong>Packet filter</strong> additions: <code>filter dryrun</code> (count drops but keep forwarding), a per-origin <strong>advert window</strong> (<code>filter advert &lt;hours&gt;</code>), blocked <strong>path prefixes</strong> (<code>filter path</code>), <strong>sender and text rules</strong> that block, throttle or dose a bot (<code>filter sender</code> / <code>filter text</code>, readable channels via <code>filter watch</code>), a <strong>message age limit</strong> (<code>filter age</code>), and saved-airtime stats (<code>filter stats air</code>). <Doc href={DOCS.packetFilter}>Packet filter reference</Doc>.</>,
          <><code>set dc.gate</code> now accepts <code>on</code> / <code>off</code> (and rejects anything else instead of silently disabling), and the docs now state that the <code>dc.gate</code> threshold is a share of the <strong>duty-cycle budget</strong>, not of wall-clock time.</>,
        ],
      },
      {
        version: 'v1.17.1.01',
        date: '2026-09-11',
        title: 'Repeater',
        items: [
          <>Consolidated every DMC repeater feature onto <code>dmc-dev</code> on top of upstream <code>dev</code>: filter drop <strong>statistics</strong> (<code>filter stats</code>) and the <strong>soft cutoff</strong> for rate limits (<code>filter rate &lt;type&gt; &lt;limit&gt; &lt;secs&gt; [soft]</code>).</>,
          <><strong>Duty-cycle region gating</strong> (<code>dc.gate</code>) is no longer observer-only: the plain repeater has it too.</>,
          <>New <code>set dutycycle auto</code> (the default): the limit follows the configured frequency using the 863-870 MHz ETSI table, e.g. 10% at 869.4-869.65 MHz.</>,
        ],
      },
      {
        version: 'v1.17.1-dev',
        date: '2026-09-14',
        title: 'MQTT Observer (dev channel)',
        items: [
          <>New rolling <strong>dev pre-release</strong> of the MQTT Observer firmware, based on upstream MeshCore <strong>v1.17.1</strong> (<code>dmc-observer-dev</code>). Flash the new <strong>1.17.1-dev</strong> builds from the <strong>DutchMeshCore-MQTT-Firmware</strong> group in the Flasher. <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/observer-mqtt-dev">Release: observer-mqtt-dev</Doc>.</>,
          <>New on-device <code>ota branch [stable|dev|default]</code> command: switch the OTA channel a node pulls from at runtime (persisted, no re-flash). A node flashed from the dev channel keeps receiving dev updates until you switch it back with <code>ota branch stable</code>.</>,
          <>The dev channel is served from <code>ota.dutchmeshcore.nl</code> and is a <strong>rolling</strong> tag (assets are replaced in place), so builds report their version as <code>v1.17.1-dev-…-observer-mqtt-&lt;hash&gt;</code>.</>,
        ],
      },
      {
        version: 'v1.17.1 · PacketLog',
        date: '2026-08-19',
        title: 'Repeater PacketLog',
        items: [
          <>New <strong>DutchMeshCore Repeater PacketLog</strong> builds: the DMC repeater firmware with per-packet RX/TX logging (<code>MESH_PACKET_LOGGING</code>) written to the USB serial console, for all 88 repeater boards. Lets an external tool – such as an <strong>MC-to-MQTT</strong> bridge or logger – ingest live packet data over serial, without the on-device MQTT stack. <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-packetlog-v1.17.1">Release: dmc-repeater-packetlog-v1.17.1</Doc>.</>,
          <>Built from the non-MQTT <code>dmc-dev</code> base, so the runtime <strong>packet filter</strong> (<code>filter</code> CLI) is included. Companion and room-server builds are unchanged. Flash it from the new <strong>DutchMeshCore-PacketLog-Firmware</strong> group in the Flasher.</>,
        ],
      },
      {
        version: 'v1.17.1',
        date: '2026-08-14',
        title: 'MQTT Observer',
        items: [
          <>Merged upstream MeshCore <strong>v1.17.1</strong> into the observer branch, so nodes now report <code>v1.17.1</code> as their version (previously only the commit hash told you a build was the latest). <Doc href={DOCS.branch}>Branch: dmc-observer-dev</Doc>.</>,
          <><strong>Scoped-reply routing fix</strong>: replies are no longer dropped when <code>flood.max.unscoped</code> is low.</>,
          <>New <code>radio.fem.txgain on|off</code> command, and a fix so <code>radio.fem.rxgain</code> persists, for boards with a controllable FEM PA (Station G3). The toolbox USB Setup already manages both.</>,
          <>Other upstream fixes merged: nRF52 radio entropy combined with the CC310 hardware RNG, plus pin fixes for Heltec T1, Heltec MeshPocket, and LilyGo T-Echo Lite.</>,
        ],
      },
      {
        version: 'v1.17.0',
        date: '2026-08-12',
        title: 'MQTT Observer',
        items: [
          <>Rebuilt cleanly on upstream MeshCore <strong>v1.17.0</strong> as a merge of the observer firmware and the DutchMeshCore fork (branding, boards, CI). <Doc href={DOCS.branch}>Branch: dmc-observer-dev</Doc>.</>,
          <>MQTT observer bridge: up to 6 broker slots, 35 built-in broker presets, and status / packets / raw / TX / RX publishing. <Doc href={DOCS.mqttImpl}>MQTT implementation guide</Doc>.</>,
          <><strong>Per-broker packet filter</strong>: a per-slot allowlist of MeshCore payload types (<code>set mqttN.filter all|none|list</code>), so each broker can receive a different packet mix. <Doc href={DOCS.brokerFilter}>Per-broker filter reference</Doc>.</>,
          <><strong>Neighbour discovery</strong>: publish the zero-hop neighbour table (SNR, last-heard age, region scopes) to the <code>neighbors</code> topic, one-shot (<code>discover.scopes</code>) or periodically (<code>mqtt.neighbors</code>). <Doc href={DOCS.neighbours}>Neighbour discovery reference</Doc>.</>,
          <><strong>Repeater packet filter</strong> (RF): drop flooded packets by hop count, per-type rate, channel, path-hash size, and malformed group messages. <Doc href={DOCS.packetFilter}>Packet filter reference</Doc>.</>,
          <>On-device <strong>WebConfig</strong> captive-portal, radio watchdog, SNMP agent, and fault alerts.</>,
          <>Pull-based <strong>OTA</strong> pointed at DutchMeshCore releases (<code>ota.dutchmeshcore.nl</code>); default broker slots <code>dutchmeshcore-1</code> / <code>dutchmeshcore-2</code> / <code>meshcore-analyzer-eu</code>, timezone Europe/Amsterdam.</>,
          <>Heltec Wireless Tracker v1.1 fixes (ST7735 HSPI guard, PA-power guard, active-high VEXT) and non-PSRAM board support (3 MQTT slots, tight-heap tuning).</>,
          <>Merged the latest upstream board and radio fixes: Heltec T096 pins, T-Echo Card TCXO, ProMicro pinmap, T-Beam Supreme S3 display recovery, Station G3 external FEM prefs, LR2021 preamble / IRQ-timeout.</>,
          <>Full CLI reference for every command. <Doc href={DOCS.cli}>CLI commands</Doc>.</>,
        ],
      },
    ],
    toolbox: [
      {
        version: 'Outdated information corrected',
        date: '2027-01-02',
        items: [
          <><a href="#/mqtt-cli">MQTT CLI</a>: a slot is emptied before its preset moves to another one, because the firmware refuses a preset that is in two slots. Without an airport code there is no more <code>XXX</code> line, and unfinished lines stay out of Copy all. Two broker presets added.</>,
          <><a href="#/cli-wiki">CLI Wiki</a>: clock mesh, battery gate, radio2, fleet and the allow and SNR rules are marked as released in v1.19.0.1. About fifty explanations say more exactly what a command does, and the read-only password was added.</>,
          <><strong>Region gating</strong>: a repeater updated from v1.18.0.1 or v1.19.0 keeps the old values 35 and 10. Set them to 5 and 2 yourself.</>,
          <>Filter pages: the limits that apply by default, the longest pattern, and what does not work yet on the stable companion. The busy example no longer raises the hop limit for direct messages.</>,
          <>Getting started names both DMC companion builds and the radio setting to change first.</>,
        ],
      },
      {
        version: "Filter commands to copy, and uploads that tell you what happened",
        date: '2027-01-02',
        items: [
          <>New page <a href="#/filter-commands">Most used filter commands</a>: copy a command by what you want to do, such as blocking a bot or slowing someone down. Each one names the firmware it works on and how to take it back, with a table of all pattern signs.</>,
          <><strong>Filter templates</strong> and <strong>Share settings</strong> now accept each other's files, and a backup of USB Setup. Name, author and firmware are no longer required.</>,
          <>When something in a file cannot be used, the page lists it with the reason, instead of leaving it out without a word.</>,
          <>Sending to a radio goes on after a command without an answer. Afterwards the radio is read again, and you see exactly what is missing. Try again sends only that.</>,
          <>After an import with dry run first, the page says that the filter still blocks nothing, with a button to switch dry-run off.</>,
          <>The filter pages named many features as dev builds that are in the stable v1.19.0 or v1.19.0.1. That is corrected.</>,
        ],
      },
      {
        version: 'filter echo on the companion filter pages',
        date: '2027-01-02',
        items: [
          <>The <strong>Filter CLI</strong> page has the new setting when you choose Companion, and the filter guide and command list explain it. Each place also says what it does not do and what you can miss. It is not in filter templates: everyone switches it on for themselves.</>,
        ],
      },
      {
        version: 'Filter template for companions: the newest Dutch spam',
        date: '2027-01-01',
        items: [
          <>New template <strong>Spam on the Dutch channels, longer rules</strong>. The spam uses other names now: of the spam from 28 to 31 December the existing template hid 26%, the new one 55%. It also hides fewer messages of people (0.14% instead of 0.26%), but fewer repeated copies too (91% instead of 93%). Almost half of the newest spam still gets through.</>,
          <>It needs companion firmware of 31 December 2026 or later, and does not fit on STM32. Do you use the existing template? Choose to erase your rules first.</>,
        ],
      },
      {
        version: 'Photos over the mesh: 14 photos, two sizes',
        date: '2026-12-31',
        items: [
          <>The page <a href="#/mesh-photos">Photos over the mesh</a> was about one photo: the largest that we know of. We have now searched the whole history of the EU MeshCore Analyzer and found 14, from 12 senders. The page shows a middle-sized photo beside the large one, and the calculator lets you choose. A middle-sized photo costs as much transmit time as 54 ordinary messages at SF7, the large one 96.</>,
          <>The template <strong>Block MeshWave photos</strong> now also drops the shortest pieces of a photo. Do you use it already? Load it again. Four of the 14 photos were not on Public: the page explains how to let your repeater read another channel too.</>,
          <>Also new: a measurement on a real repeater. One photo pushed it to 15% transmit time in one minute, against 1.5% on average that day.</>,
        ],
      },
      {
        version: 'Companion with a web page: more about each packet',
        date: '2026-12-31',
        items: [
          <>New files of the <a href="#/companion-web-test">test firmware</a>. Click a packet on the Packets page to see its frequency error: how far beside the frequency of your radio it was sent. Long packets show up too now. The filter page holds up to 64 rules for senders and 64 for texts, instead of 8. The demo has all of it.</>,
        ],
      },
      {
        version: 'New page: photos over the mesh',
        date: '2026-12-31',
        items: [
          <>The new page <a href="#/mesh-photos">Photos over the mesh</a>, under Guides, shows what one photo from the MeshWave app costs: as much transmit time as 96 ordinary messages, on every repeater that relays it. With an animated mesh, a calculator, what the 10% limit means, and what you can do about it.</>,
          <>A switch shows it all at SF7 (the Netherlands) or SF8 (most of Europe). At SF8 one photo takes 89 seconds of transmit time instead of 33, and only three photos an hour fit in the 10%.</>,
        ],
      },
      {
        version: 'Filter template: MeshWave photos',
        date: '2026-12-31',
        items: [
          <>New template <strong>Block MeshWave photos</strong>. The MeshWave app sends a photo over the Public channel as a row of text messages: more than 50 for one small photo, some of them relayed by up to 62 repeaters. The template drops those with two text rules.</>,
          <>Ordinary messages from MeshWave users still get through. In 23 hours of Public traffic (10,496 messages) the rules matched only the photo messages. Photos in private channels and direct messages cannot be recognised.</>,
        ],
      },
      {
        version: 'Frequency error in the MQTT messages',
        date: '2026-12-31',
        items: [
          <>The <a href="#/mqtt-cli">MQTT page</a> describes the new field <code>freq_error</code>, the command list has <code>mqttN.freqerror</code>, and the demo of the <a href="#/observer-settings">settings page</a> has the setting too.</>,
        ],
      },
      {
        version: 'New page: help test the receive fix 0x8A3',
        date: '2026-12-29',
        items: [
          <>Test firmware for radios with an SX1262, for 57 boards. It should miss fewer weak packets when there is a strong signal nearby. The new page <a href="#/rx-fix-test">Receive fix 0x8A3</a>, under Firmware, tells what it fixes, what others measured, how to test and where to report.</>,
        ],
      },
      {
        version: 'Demo: the settings page of the MQTT observer',
        date: '2026-12-29',
        items: [
          <>Try the settings page of the <a href="#/observer-settings">MQTT observer</a> in your browser, without a node: the page of a node on your network, and the first setup of a new one. The page also tells how to open it on your own node.</>,
        ],
      },
      {
        version: 'Companion with a web page: shorter settings',
        date: '2026-12-29',
        items: [
          <>New files of the <a href="#/companion-web-test">test firmware</a>, after the first feedback. The settings start with what most people need, and the rest is one tap away under Advanced. You choose your country for the radio settings: the Netherlands has SF7 now. The message filter is one choice, such as "Known spam names". The demo has all of it.</>,
        ],
      },
      {
        version: 'New page: help test the companion with a web page',
        date: '2026-12-29',
        items: [
          <>Test firmware for 13 boards: a companion radio that you open in a browser, with Bluetooth at the same time. The new page <a href="#/companion-web-test">Companion with a web page</a> tells which apps can connect, what to expect, what to test and how to report it. Its demo lets you try the page in your browser, without a radio.</>,
        ],
      },
      {
        version: 'Companion template: two text rules',
        date: '2026-12-29',
        items: [
          <>The template <strong>Spam on the Dutch channels</strong> also looks at the text. It hides messages that end in two or more spaces, which marks the copies the spam makes of real messages, and messages of 9 bytes or more without any ordinary letter, digit or punctuation mark, such as the random characters.</>,
          <>In two weeks of traffic on six Dutch channels, 14 of 2,878 ordinary messages would have been hidden; without the two text rules, 7. A message of only emoji (three or more) or fully in another script, such as Cyrillic, is hidden too: leave out the second text rule if you want to read those.</>,
        ],
      },
      {
        version: 'Filter template: made-up hops',
        date: '2026-12-28',
        items: [
          <>New template <strong>Spam: made-up hops</strong>. It fills the made-up hops list (<code>filter forged</code>) with the 52 hashes of the Dutch spam generator, next to the persona names, the malformed scan, the loop check and the limits for requests and direct messages.</>,
          <>It is the first template that is not for every repeater: STM32 boards lack this rule, so the toolbox skips it there and says so. It needs firmware v1.19.0.1-dev. The hashes belong to real repeaters, so run it in dry-run first.</>,
        ],
      },
      {
        version: 'Filter templates for companions',
        date: '2026-12-28',
        items: [
          <>New section <strong>For companions</strong> on Filter templates, with three templates for the receive filter of a DMC companion: spam on the Dutch channels, only the persona names, and a careful start with broken and late messages. They hide messages from you and change nothing for others.</>,
          <>Look at the commands, copy them or download the file. The web page of a companion, now in testing, can load these templates by itself. The made-up hops need companion firmware with <code>filter forged</code>; older firmware answers that command with an error.</>,
        ],
      },
      {
        version: 'Filter templates: new hop limits',
        date: '2026-12-27',
        items: [
          <>Three spam templates have new hop limits, measured again on Dutch traffic up to 26 December 2026. <strong>Spam: busy city repeater</strong>: direct messages from 20 to 24 hops, acknowledgements from 24 to 32. <strong>Spam: high site</strong>: responses from 20 to 24. <strong>Spam: entry area</strong>: responses from 24 to 20.</>,
          <>In the test the city template now stops fewer ordinary floods: 2,396 instead of 2,567 of 97,825. The other two hardly change. The other four spam templates stay the same. If you use one of the three, import it again.</>,
        ],
      },
      {
        version: 'CLI reference: login of the update page',
        date: '2026-12-27',
        items: [
          <>The descriptions of <code>start ota</code> and <code>start ota ap</code> say that on newer DMC builds the update page asks for a login: user <code>admin</code> and the node's admin password.</>,
          <>The <strong>Start OTA</strong> button of USB Setup shows the node's own answer when it refuses, for example because no admin password is set. It used to say that the update had started.</>,
        ],
      },
      {
        version: 'Filter: lists the node could not send whole',
        date: '2026-12-27',
        items: [
          <>A node's reply holds at most 160 bytes, so a long filter list can arrive cut short. The filter panel used to take the part it got for the whole list, and editing it could lose or double the entries it never saw. It now shows the part that was read, says so and locks that list; everything else stays editable. Change such a list with commands.</>,
          <>In the table per payload type only the rate limits that were not read are locked.</>,
          <>Importing shared settings, a backup or a template skips such a list and names it. An export marks it, so the part is never taken for the whole list on another node.</>,
          <>An import also leaves the settings alone that decide what a skipped list does, such as filter on/off, dry-run, the whitelist limit and the allow exceptions of sender rules. Otherwise the node could drop more than you meant. The note names them.</>,
          <>A sender or text rule with a comma, such as <code>{'x{2,4}'}</code>, is read as one rule. The panel used to split it, and saving could then replace it with another rule. You can now also add such a rule in the panel and keep it in a backup or template. Changing one rule sends only the commands for that rule.</>,
          <>A channel name with a comma, such as <code>#a,b</code>, is now read as one name too.</>,
          <>Did you make a backup earlier on a node with a comma in a rule or channel name? Make it again: the old backup holds the split parts instead of the rule or channel you had.</>,
          <>The filter templates page tells you which lists a template of your radio does not have whole.</>,
        ],
      },
      {
        version: 'MQTT messages: made-up hops and airtime gate',
        date: '2026-12-26',
        items: [
          <>The <code>filter</code> example on the MQTT page has the new <code>forged</code> and <code>air_gate</code> counters, with a note on how to read them and their SNMP numbers.</>,
        ],
      },
      {
        version: 'Filter: made-up hops',
        date: '2026-12-26',
        items: [
          <>The filter panel, the CLI generator and filter templates can fill the made-up hops list: paste hashes, or add the list for the Dutch spam generator (52 hashes) with one button. The CLI reference and the filter guide explain it.</>,
        ],
      },
      {
        version: 'Filter: airtime per neighbour',
        date: '2026-12-26',
        items: [
          <>The filter panel shows the measured airtime per neighbour and sets the airtime gate and its limit; the CLI generator, the CLI reference, the filter guide and filter templates know them too. They are only read from and sent to firmware that has them.</>,
        ],
      },
      {
        version: 'Third-party firmware: MeshCore FUOTA',
        date: '2026-12-19',
        items: [
          <>New page <strong>FUOTA firmware</strong> under Firmware, linked from the flasher as third-party firmware: flash Marcel Verdult's MeshCore FUOTA (repeater firmware for nRF52840 boards that takes later updates over LoRa) over USB, with a check of the download's SHA-256 and of the SoftDevice, or download the UF2 file. It explains that it is alpha, closed source and not DMC firmware, how to set a node up after flashing and how to go back. Bugs go to its author.</>,
          <>USB Setup says so when a radio runs MeshCore FUOTA.</>,
        ],
      },
      {
        version: 'Filter: daily limit, first hops, key rules and STM32 boards',
        date: '2026-12-18',
        items: [
          <>The filter panel, the CLI generator and filter templates know the whitelist's daily limit, first-hops path matching, full-key rules and the login sweep and dead-target checks. They are only read from and sent to firmware that has them.</>,
          <>On an STM32 repeater the filter panel says which rules the board leaves out instead of failing on them, and a template import lists those commands as not on this board.</>,
          <>The <strong>Geofence generator</strong> can match the circle's repeaters against the first hops of the path only, and uses all 16 path prefixes of current firmware.</>,
          <>The MQTT example of the <code>filter</code> topic shows the keys of observer PR #148 (merged 19 December 2026): the loop, whitelist with its daily limit, unscoped, multipart, advert time, first hops, key rules and per-flow blocks with login sweep and dead targets. Older observers leave them out.</>,
        ],
      },
      {
        version: 'Geofence generator',
        date: '2026-12-18',
        items: [
          <>New <strong>Geofence generator</strong>: draw a circle on the map, see the known repeaters inside it and block traffic through them with <code>filter path add</code>, using the shortest prefix that is unique among the known repeaters (at least 4 hex digits). It warns when a prefix also hits repeaters outside the circle and when the circle holds more than the 8 prefixes the firmware keeps. Download the result as a filter template or import it to a radio, with dry run first. The repeater list comes from the public MeshCore map (Benelux, refreshed daily), or upload your own CSV or JSON.</>,
        ],
      },
      {
        version: 'Filter templates',
        date: '2026-12-18',
        items: [
          <>New <strong>Filter templates</strong> page: ready-made filter settings with a preview of their commands, a download, and import to a radio over USB (with an optional dry run first, unsupported commands skipped and private channel keys shown before they are sent). Export a radio's filter as a template, or load your own. A contributor guide explains how to add one to the repository.</>,
          <>The filter panel knows the un-scoped hop limits, the multipart and advert time checks and the per-flow limits that are in review for the firmware. It only shows them for firmware that lists them.</>,
        ],
      },
      {
        version: 'Filter loop check and channel whitelist',
        date: '2026-12-18',
        items: [
          <>The <strong>Packet filter</strong> panel in USB Setup has a loop check switch and a channel whitelist (on/off, up to 16 channels, hash-only per entry, a private channel by its hash byte). Both are read from and written to the node, and come along in a shared filter file. The CLI Wiki, command help, Filter CLI page and filter guide describe <code>filter loop</code>, <code>filter whitelist</code> and the group data now dropped by <code>filter channel</code>.</>,
        ],
      },
      {
        version: 'Region gating and filter help updated',
        date: '2026-12-12',
        items: [
          <>The <strong>Region Gating</strong> panel, CLI Wiki and command help show the new <code>dc.gate</code> defaults (5 and 2) and say when to set the hysteresis yourself. The filter panel, Filter CLI page and filter guide explain <code>\s</code>.</>,
        ],
      },
      {
        version: 'Firmware pages: credit to agessaman',
        date: '2026-12-05',
        items: [
          <>The MQTT / Observer and Companion Observer firmware descriptions and the MQTT CLI page say again that the DMC observer is a fork of agessaman's observer firmware, with a link to it. The MQTT CLI slot note now says all 6 slots can be active with PSRAM.</>,
        ],
      },
      {
        version: 'Accessibility: settings button in the header',
        date: '2026-12-04',
        items: [
          <>The display settings (text size, font, spacing, motion, contrast, link underlines) now open from an <strong>accessibility button</strong> in the header, between theme and language, on every page. The Accessibility page keeps what the toolbox does for keyboard and screen reader users, and opens the same settings.</>,
        ],
      },
      {
        version: 'USB Setup: DMC features of 4 December',
        date: '2026-12-04',
        items: [
          <>New <strong>Mesh clock</strong> panel for <code>clock mesh</code>: on/off, quorum (3-16), window (10-3600 s) and sample timeout (10-1440 min), plus a live status (waiting or synced, sources, last sync and its step, standby reason, node clock).</>,
          <>New <strong>Power</strong> panel for <code>radio.rxps</code> (receive power save, off or 1-3, with a read-out of the listen share) and <code>cpu.freq</code> (default, 80, 160 or 240 MHz). Each control only shows when the node does not reply <code>unsupported</code>.</>,
          <>New <strong>Second preset (radio2)</strong> panel: the preset (frequency, bandwidth, SF, CR), period, window, wait, TTL, transmit, what may cross and the direction, plus <code>radio2 status</code> and <code>radio2 stats</code> read-outs. Parsing copes with replies cut at 160 bytes.</>,
          <>New <strong>Fleet jobs</strong> panel to enrol a repeater: channel, the two admin key slots, tags, highest level, ack spread, on/off, status and counters. These are sent right away and are not in a backup, since the node never shows the channel secret or keys again.</>,
          <>Packet filter: <strong>private watch channels</strong> by key (masked input; the key is never shown again and never put in a backup or shared file), <strong>allow exceptions</strong> (<code>filter allow</code>), a <strong>minimum SNR</strong> (<code>filter snr</code>, quarter-dB steps), the advert cache fill as the node reports it (<code>cache N/M</code>), and a short pattern-syntax hint for sender and text rules.</>,
          <>Every panel only appears on firmware that answers its command. Backups carry the mesh clock, power and second-preset settings. <Doc href={DOCS.cli}>CLI commands</Doc> · <Doc href={DOCS.packetFilter}>Packet filter reference</Doc>.</>,
        ],
      },
      {
        version: 'Toolbox: fleet jobs page',
        date: '2026-12-04',
        items: [
          <>New <strong>Fleet jobs</strong> page (Guides): make or load an admin key, sign a job, send it through a USB companion and check acks, all in the browser. Jobs are byte-identical to the firmware's <code>dmc_fleet.py</code>; job numbers run 1, 2, 3 per key and the last one is remembered in the browser. The private key is never uploaded or stored.</>,
        ],
      },
      {
        version: 'USB Setup: battery gate',
        date: '2026-12-04',
        items: [
          <>New <strong>Battery gate</strong> panel for the repeater <code>bat.gate</code>: switch it on or off and set the cut-off and resume voltage (mV), plus a live status read (forwarding or suspended, battery voltage or "no battery reading", time in that state, how often it suspended and how many packets it held back). Shown only on DMC repeater firmware that answers <code>get bat.gate</code> with on/off.</>,
          <>The panel checks that resume is above cut-off and in range (2000-30000 mV), and sends the two values in the order the firmware accepts: resume first when raising both, cut-off first when lowering both. Backups carry the setting.</>,
        ],
      },
      {
        version: 'Toolbox: 13 more languages',
        date: '2026-12-03',
        items: [
          <>The toolbox is also available in French, Spanish, Italian, Polish, Portuguese, Czech, Swedish, Danish, Norwegian, Finnish, Hungarian, Romanian and Greek, the same languages as meshcore-info.eu. They are machine-translated and listed under <strong>Machine-translated</strong> in the language menu. Each page shows a short notice with a link to report a mistake.</>,
          <>Anything not yet translated shows in English, and so does this changelog.</>,
        ],
      },
      {
        version: 'Accessibility: display settings',
        date: '2026-12-03',
        items: [
          <>New <strong>Accessibility</strong> page (footer, "This site"): text size up to 150%, a choice of font (IBM Plex Sans, OpenDyslexic or Atkinson Hyperlegible Next), wider text spacing, reduced motion, more contrast and always-underlined links. Choices apply at once and are kept in this browser.</>,
          <>For everyone: text follows the browser's own font size setting, reduced motion and more contrast follow the operating system, and the header switches to the menu button sooner at larger text.</>,
        ],
      },
      {
        version: 'Channel browser: compact cards, local first',
        date: '2026-12-03',
        items: [
          <>Cards show at most six scopes, Dutch first, with a <strong>+N</strong> chip that opens the details, and a reach line with the number of countries and scopes. The key moved to the details. A global channel with over a thousand scopes no longer makes its card thousands of pixels tall.</>,
          <>List rows stay on one line with a clickable scope count; sorting by scopes sorts by that count. The details group the scopes per country, NL first, with a filter box.</>,
          <>The default order is <strong>local first</strong>: Dutch-only channels, then mostly Dutch, global with NL, and the rest. A sort menu also offers recently active, most messages, widest reach and name.</>,
          <>The source line moved into the page subtitle; the headline figures are always shown and the top-10 lists fold under Highlights.</>,
        ],
      },
      {
        version: 'CLI Wiki & flasher: MeshCore 1.19.0',
        date: '2026-12-03',
        items: [
          <><strong>CLI Wiki</strong>, official MeshCore view: the commands new in v1.19.0, with a <strong>v1.19.0</strong> badge: <code>advert.loc</code> and the <code>gps fix</code> commands on every server role, the companion's GPS commands, <code>adc.multiplier</code>, <code>ble.name</code>, <code>buzzer</code> and the <code>ui.*</code> display settings, <code>get</code> / <code>set ro.password</code> for repeaters and sensors, and the <code>gps guard</code> commands of builds that have them. The DMC and Meshcomod views are unchanged.</>,
          <><strong>Flasher</strong>: official v1.19.0 is offered. The recommended version stays 1.18.0 until DMC publishes a stable 1.19.0.x.</>,
        ],
      },
      {
        version: 'Flasher: stable or dev',
        date: '2026-12-02',
        items: [
          <>The rolling <strong>dev builds</strong> are listed again. Every version in the dropdowns says which it is, e.g. <strong>1.18.0.1 (stable)</strong> and <strong>1.18.0.1-dev (dev)</strong>, and a group opens on the stable release rather than the dev build of the same version.</>,
          <>The firmware lists are refreshed after each DMC firmware release, not only once a day.</>,
        ],
      },
      {
        version: 'MQTT & home page: DutchMeshCore destinations',
        date: '2026-12-02',
        items: [
          <>The <strong>MQTT bridge</strong> and <strong>MQTT setup</strong> pages describe only the DutchMeshCore collectors (<code>dutchmeshcore-1</code>, <code>dutchmeshcore-2</code>) and <code>meshcore-analyzer-eu</code>. The preset picker lists every firmware preset by its firmware name, and the login fields follow what the firmware needs for the chosen preset.</>,
          <>CLI Wiki descriptions no longer name other brokers; the commands are unchanged.</>,
          <>Home page: the MeshCore Analyzers list only shows analyzers that get DutchMeshCore data (Cornmeister.nl, MC-Radar, MC Spam Detector and MeshCore Analyzer EU). MeshRank moved to the connected projects page.</>,
        ],
      },
      {
        version: 'Toolbox: DutchMeshCore colours',
        date: '2026-12-02',
        items: [
          <>The toolbox now has the DutchMeshCore colours in dark and light mode: brand blue for links, buttons and focus, brand red only in the logo. meshcore-info.eu keeps its own look.</>,
          <>Warnings are amber; red is kept for what can be lost or broken (erasing a device, replacing its identity, a private key) and for errors. Text and badges meet WCAG AA contrast in both modes.</>,
        ],
      },
      {
        version: 'Toolbox: new look and easier to find things',
        date: '2026-12-01',
        items: [
          <>New look, shared with meshcore-info.eu: one header with menus, dark and light mode, and a footer.</>,
          <>Every page starts the same way: the section, the title and one line on what the page does. Titles match the menu.</>,
          <>The home page shows every tool as a card, by task. Press / or Ctrl+K to search pages, sections and CLI commands.</>,
          <>Long pages have a "#" link at each section and an "On this page" list. A link such as <code>#/filter-guide#dry-run</code> opens at that section.</>,
          <>The CLI wiki, the changelog tab and the channel browser filters are in the address, so you can share a view.</>,
          <>Every command block has a Copy button.</>,
          <>Pages say when their facts were last checked. The flasher shows the date of the firmware lists, and the channel browser says when it shows sample data.</>,
        ],
      },
      {
        version: 'Filter: hash-only channels & key matching',
        date: '2026-12-01',
        items: [
          <><strong>Fix:</strong> a channel blocked with <code>filter channel add hash</code> was read as a channel named e.g. <code>#bot (23 hash)</code>, so applying, sharing or restoring the filter lost the hash-only mode. The last channel of a long, cut-off list was misread too. Files saved with the wrong name are repaired when you load them.</>,
          <><strong>Filter CLI, Filter guide and USB Setup</strong>: each blocked channel has a <strong>Hash only</strong> switch. On older firmware the command would block a channel named <code>hash</code>, so with a node connected the switch only appears when the node supports it, and the Filter CLI generator warns about it.</>,
          <>Channel names over 31 bytes are refused, like the firmware does. Restoring a backup now checks the filter settings in it.</>,
          <><strong>CLI Wiki and Filter guide</strong>: updated for the 1 December dev builds (matching by key, <code>filter channel add hash</code>, rate-limit order, malformed scan). <code>filter age</code> is now described in both directions.</>,
          <><strong>USB Setup</strong>: the help of the filter panel described options that do not exist; rewritten.</>,
        ],
      },
      {
        version: 'Flasher & CLI Wiki: Companion Observer',
        date: '2026-11-23',
        items: [
          <><strong>Flasher</strong>: new group <strong>DutchMeshCore Companion Observer Firmware</strong> for the <code>dmc-companion-observer-*</code> releases, with App update and Full flash per board. The companion filter group no longer picks up these releases.</>,
          <><strong>CLI Wiki</strong>: new variant <strong>DutchMeshCore – Companion Observer</strong>: the companion CLI, the observer's MQTT and WiFi settings and the receive filter, without the OTA, SNMP, alert and neighbour commands it does not have.</>,
          <><strong>CLI Wiki</strong>: added the new observer commands <code>mqtt.selfheal</code>, <code>mqtt.breaker.interval</code>, <code>get mqtt.stacks</code>, <code>get crash</code> / <code>clear crash</code>, <code>mqtt.neighbors auto</code> and per-slot <code>mqttN.neighbors</code>, plus <code>wifi.txpower</code> and per-slot <code>mqttN.iata</code>.</>,
          <><strong>USB Setup</strong>: a <strong>WiFi IPv6</strong> checkbox in the WiFi settings, shown only when the observer answers <code>get wifi.ipv6</code>; backups carry the setting. The CLI Wiki lists <code>wifi.ipv6</code>.</>,
          <><strong>USB Setup</strong>: the broker preset list now has all <strong>42</strong> firmware presets (adds <code>sacmesh</code>, <code>upstatemesh</code>, <code>comchan</code> and <code>virginiamesh</code>).</>,
        ],
      },
      {
        version: 'Flasher: reset after flashing',
        date: '2026-10-22',
        items: [
          <><strong>Flasher</strong>: ESP32 boards now start the new firmware after flashing instead of staying in the bootloader until you press reset. A failed flash now shows the error screen (it showed done before) and releases the serial port, so Retry works.</>,
        ],
      },
      {
        version: 'USB Setup & CLI Wiki: dc.gate true TX duty',
        date: '2026-10-19',
        items: [
          <><strong>Region Gating</strong> panel, CLI Wiki and command help now describe the <code>dc.gate</code> threshold as the true TX duty cycle (default 35) instead of a share of the duty-cycle budget (default 70). The live status reads <code>duty</code>, and the default the panel falls back to is 35.</>,
        ],
      },
      {
        version: 'CLI Wiki & filter: v1.18 companion and Meshcomod',
        date: '2026-10-16',
        items: [
          <><strong>CLI Wiki</strong>: since v1.18 the companion has a small CLI of its own (app command line, USB serial, remote CLI). The companion view now lists only what it answers, and adds <code>set pin</code>, <code>get</code> / <code>set tz.offset</code> and the WiFi commands of WiFi builds (<code>wifi.enabled</code>, <code>wifi.clear</code>, <code>get wifi.ip</code>). Also new: <code>get</code> / <code>set cad</code>.</>,
          <>FEM gain (<code>radio.fem.rxgain</code> / <code>txgain</code>) and fan control are board commands upstream in v1.18, so they now show for every role, with the boards named. Commands only on DMC dev builds carry a <strong>v1.18-dev</strong> badge. Notes added for <code>set repeat on</code> on room servers, <code>set af</code> (0-9), <code>agc.reset.interval</code> (seconds) and the <code>loop.detect</code> default; <code>region load</code> is described as the multi-line import it is.</>,
          <>New CLI Wiki variant <strong>Meshcomod (EV Fork) – Companion</strong>: its companion CLI, the receive filter, SNMP, live WiFi settings and <code>ota check</code> / <code>ota update</code> / <code>ota url</code> for the command contact.</>,
          <>CLI Wiki variants now link their own docs: the Meshcomod receive filter, <strong>SNMP OID table</strong> (the DMC observer tree plus companion values under <code>.9</code> and receive-filter counters under <code>.10</code>), OTA and fork changelog, and the DMC observer CLI and SNMP references.</>,
          <><strong>Filter CLI generator</strong>: new <strong>Meshcomod companion</strong> target that only emits the commands the companion receive filter has. USB Setup and the filter guide recognise its status line (<code>Filter on: Hidden [...]</code>) and only offer its settings; the guide has a new companion section on hidden vs dropped messages.</>,
          <><strong>USB Setup</strong>: on room servers with v1.18 or later the repeat box can only be turned off, because the firmware refuses <code>set repeat on</code>.</>,
          <><strong>USB Setup</strong> now connects to a v1.18 <strong>companion</strong> on its serial console (the official firmware in CLI Rescue, Meshcomod at any time on ESP32): name, radio and the advanced radio settings it answers, plus the receive filter on Meshcomod. Sections a companion does not have are hidden.</>,
          <><strong>Flasher</strong>: the Meshcomod nRF52 builds (Seeed Wio Tracker L1, BLE and USB companion) are now listed. Only its ESP32 builds were picked up before.</>,
        ],
      },
      {
        version: 'Filter, CLI & flasher: current DMC dev firmware',
        date: '2026-10-15',
        items: [
          <>USB Setup and the <strong>Filter CLI generator</strong> now cover the new packet-filter settings: dry-run, the soft cutoff per type, the advert window, the message age limit, blocked path prefixes, sender / text rules and the watch list. Each is read from the device and only shown when the connected firmware answers it, so v1.17.1 builds keep working. Share files from before still import.</>,
          <><strong>Fix:</strong> on firmware with the soft cutoff, USB Setup read every rate limit back as the default (the reply gained a third column), and saving wiped any configured soft cutoff.</>,
          <><strong>Region Gating</strong> panel: the help text wrongly described <code>dc.gate</code> as neighbour-count based; it now explains the duty-cycle budget model in NL / EN / DE. The panel now shows on any DMC firmware that answers <code>get dc.gate</code> with on/off, and no longer on firmware that replies <code>??: dc.gate</code>.</>,
          <><strong>CLI Wiki</strong>: added the new filter commands, <code>set dutycycle auto</code>, <code>stop ota</code>, <code>start ota ap</code>, <code>ota branch</code> prod/beta, <code>get link.status</code> / <code>link.diag</code> / <code>link.dns</code>, <code>mqtt.advert.verify</code>, fan control, <code>power</code> and <code>gps diag</code>, and corrected the <code>dc.gate</code> descriptions.</>,
          <>MQTT broker presets updated to all <strong>38</strong> (adds <code>ntxmesh</code>, <code>bsmesh</code>, <code>marwoj</code>).</>,
          <><strong>Flasher</strong>: the rolling <code>dmc-repeater-dev</code> and <code>dmc-repeater-packetlog-dev</code> builds are listed with the version from the file name (now <strong>1.18.0-dev</strong>) instead of a bare "dev".</>,
        ],
      },
      {
        version: 'USB Setup: region & region gating',
        date: '2026-08-24',
        items: [
          <>New <strong>Region</strong> panel in USB Setup: edit the repeater's region tree (add / rename / remove regions, flood allow / deny, and pick the <strong>home</strong> and <strong>default</strong> scope), discover zero-hop <strong>neighbours</strong> (<code>discover.neighbors</code> / <code>discover.scopes</code>), and share or import the config as JSON aligned with config.meshcore.io. Region is a base repeater feature (v1.10+), shown for any region-capable device.</>,
          <>Separate <strong>Region Gating</strong> panel for <strong>duty-cycle region gating</strong> (<code>dc.gate</code> enable, threshold and hysteresis, plus a live status read), shown only on DMC MQTT observer firmware that answers <code>get dc.gate</code>.</>,
          <>Saving applies the tree to the device with discrete <code>region put</code> / <code>remove</code> / <code>allowf</code> / <code>denyf</code> commands, and <strong>Import / Export</strong> round-trips the whole region config.</>,
          <>Documented the new region and <code>dc.gate</code> CLI commands (and corrected <code>af</code> to "airtime factor") in the CLI reference, in NL / EN / DE.</>,
        ],
      },
      {
        version: 'UI refresh: navbar, German & fonts',
        date: '2026-08-19',
        items: [
          <>Rebuilt the <strong>navbar</strong> into five grouped menus (Tools / Configure / Info) with single <strong>theme</strong> and <strong>language</strong> pickers, so it no longer wraps on longer labels; the active menu is now highlighted.</>,
          <>Added a full <strong>German (Deutsch)</strong> translation across the app, switchable via the new three-language picker (NL / EN / DE).</>,
          <>New typography: <strong>Aldrich</strong> headings, <strong>IBM Plex Sans</strong> body and <strong>IBM Plex Mono</strong> code.</>,
          <><strong>Getting Started</strong> now covers the <strong>DMC Room Server MQTT</strong> build and the WiFi OTA flow (<code>ota check</code> / <code>ota update</code>), which the CLI Wiki lists for both repeater and room-server builds.</>,
          <>New quick links: <strong>Node Settings</strong> (settings.dutchmeshcore.nl) on the home page and <strong>Triangulator</strong> in the Tools menu. MCtoMQTT now notes it needs the PacketLog firmware.</>,
          <>Accuracy fixes: corrected the PacketLog board count, fixed the USB Setup OTA / factory-reset commands (<code>start ota</code> / <code>erase</code>), documented MQTT slots 3-6 in the CLI Wiki, and refreshed stale firmware links.</>,
        ],
      },
      {
        version: 'Flasher: PacketLog firmware group',
        date: '2026-08-19',
        items: [
          <>Added the <strong>DutchMeshCore-PacketLog-Firmware</strong> group – the DMC repeater builds with serial packet logging (88 boards, v1.17.1) – alongside the existing repeater and MQTT groups.</>,
          <>All firmware maker groups now <strong>start collapsed</strong> for a cleaner list; expand the one you want.</>,
        ],
      },
      {
        version: 'USB Setup: full firmware parity',
        date: '2026-08-12',
        items: [
          <>Added the <strong>per-broker packet filter</strong> per slot (All / None plus a checkbox per packet type), mirroring the firmware. <Doc href={DOCS.brokerFilter}>Filter reference</Doc>.</>,
          <>Refreshed the broker-preset dropdown to all <strong>35</strong> presets (adds <code>meshcore-analyzer-eu</code> and others).</>,
          <><strong>Neighbour publishing</strong> controls (enable plus interval) and the <strong>radio watchdog</strong> setting, shown only on firmware that supports them. <Doc href={DOCS.neighbours}>Neighbour discovery reference</Doc>.</>,
          <>Serial <strong>bridge</strong> (RS232 / ESP-NOW), external <strong>FEM gain</strong> (RX/TX), and LR2021 side-detector SFs, capability-gated to what the connected device reports.</>,
          <><strong>Import / Export</strong> now round-trips all of the above, so a backup restores the complete observer configuration.</>,
        ],
      },
      {
        version: 'Flasher: safer flashing',
        date: '2026-08-12',
        items: [
          <>A pre-flash <strong>backup reminder</strong> that urges exporting the device config first (with a shortcut to USB Setup), because flashing can wipe MQTT / observer settings, per-slot filters, WiFi and alerts.</>,
          <>A <strong>first-time-observer warning</strong>: installing observer firmware as an app-only image is flagged, steering to the merged "Full flash" image so the partition table is written. Works for uploaded observer <code>.bin</code> files too.</>,
          <>Wording is firmware-neutral, so agessaman observer-firmware users are covered as well.</>,
        ],
      },
    ],
  },
  nl: {
    firmware: [
      {
        version: 'v1.19.0.1 · dev',
        date: '2027-01-02',
        title: 'Companion: herhaalde berichten verbergen',
        items: [
          <><strong><code>filter echo &lt;minuten&gt;</code></strong> verbergt een kanaalbericht als dezelfde afzender en tekst in de laatste zoveel minuten al op dat kanaal zijn getoond. Het is bedoeld tegen opnames van oude berichten die iemand opnieuw stuurt. Staat standaard uit, in de dev-builds van elke DMC-companion vanaf januari 2027: de DMC Companion, die met een webpagina (een veld op de pagina zelf) en de DMC Companion Observer. Meshcomod (EV Fork) heeft het vanaf pre13. <Doc href={DOCS.echo}>Echo&apos;s</Doc></>,
          <><strong>Het helpt alleen jou, niet de mesh</strong>: de berichten worden nog steeds verzonden en doorgestuurd, en kosten evenveel zendtijd.</>,
          <><strong>Je kunt echte berichten missen</strong>: het verbergt ook wat mensen expres opnieuw sturen, ongeveer 41% daarvan bij een tijd van 60 minuten.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-31',
        title: 'MQTT Observer: frequentieafwijking van elk pakket',
        items: [
          <><strong>Frequentieafwijking</strong> in de pakketberichten (<code>freq_error</code>): hoe ver naast de frequentie van je node elk pakket is verzonden, in Hz. Radio's met een SX1262, SX1268, LLCC68 of SX1276 meten dit.</>,
          <>Standaard krijgen alleen de DutchMeshCore-brokers en de EU-analyzer dit. Voor elke andere broker kies je het zelf: <code>set mqttN.freqerror on</code>, of <strong>Frequency error</strong> bij die broker op de instellingenpagina. Met <code>off</code> zet je het uit, ook voor onze eigen brokers. <Doc href={DOCS.mqttImpl}>MQTT-berichten</Doc></>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-27',
        title: 'MQTT Observer: nieuwe instellingenpagina met een tab voor buren',
        items: [
          <><strong>Tab met buren (Neighbours)</strong> op de instellingenpagina (WebConfig) van de MQTT-observer: de repeaters die je node rechtstreeks heeft gehoord, in een lijst en op een kaart, met naam, afstand, richting, signaal en wanneer ze voor het laatst zijn gehoord. De kaart werkt ook zonder internet. Voor afstanden en de kaart heeft je node een positie nodig, en een buur staat op de kaart als zijn advert een positie bevat. Na een herstart begint de lijst leeg.</>,
          <>De instellingenpagina heeft het DMC-uiterlijk, licht en donker. Velden die je hebt gewijzigd maar nog niet opgeslagen, krijgen een amberkleurige balk.</>,
          <><strong>Open de pagina via het IP-adres van de node</strong>, of via een lokale naam die eindigt op <code>.local</code>, <code>.lan</code> of <code>.home</code>. De node accepteert alleen wijzigingen vanaf zijn eigen pagina. Zit er een reverse proxy voor, laat die dan het IP-adres van de node meesturen als <code>Host</code> en de header <code>Origin</code> verwijderen.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-27',
        title: 'Inloggen op de updatepagina',
        items: [
          <>Op ESP32-borden vraagt de pagina van <code>start ota</code> om een login: gebruiker <code>admin</code> en het adminwachtwoord van de node. Dat geldt ook voor uploads met een script. Zonder adminwachtwoord blijft de pagina dicht; stel er een in met <code>password &lt;nieuw wachtwoord&gt;</code>.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-27',
        title: 'Altijd antwoord op eigenaarsinformatie',
        items: [
          <>Een app krijgt de firmwareversie, naam en eigenaarsinformatie van een repeater in één antwoord van hoogstens 163 bytes. Met een lange naam en een lange eigenaarstekst paste dat niet: er kwam geen antwoord, en de repeater kon er instabiel van worden. Nu valt het einde van de eigenaarstekst weg uit het antwoord. <code>get owner.info</code> toont nog steeds de hele tekst.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-26',
        title: 'Verzonnen hops',
        items: [
          <><strong>Verzonnen hops</strong> (<code>filter forged add &lt;hash,hash,...&gt;</code>, <code>remove</code>, <code>list [from]</code>, <code>clear</code>, <code>run &lt;2-8&gt;</code>): een kanaalflood waarvan de eerste 3 hops allemaal op je lijst staan, wordt niet doorgestuurd. Bedoeld voor de spamgenerator die hops voor zijn pad zet die hij nooit heeft genomen. De lijst is leeg tot je hem vult en houdt maximaal 128 hashes van 2 of 3 bytes. Drops in <code>filter stats forged</code>. Niet op STM32-boards.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-26',
        title: 'Zendtijd per buur',
        items: [
          <><strong>Zendtijd per buur</strong> (<code>filter air</code>, <code>filter air clear</code>): hoeveel van het afgelopen uur elke buur aan het zenden was, drukste eerst. Dit loopt altijd. Buren worden herkend aan de eerste 2 bytes van de hash, dus floods met 1-byte hops tellen niet mee.</>,
          <><strong>Optionele zendtijdlimiet</strong> (<code>filter air gate on|off</code>, <code>filter air limit &lt;1-100|auto&gt;</code>), standaard uit: van een buur die de limiet bereikt, worden kanaalberichten, kanaaldata en advertenties niet meer doorgestuurd tot hij er weer onder zit. <code>auto</code> is de wettelijke limiet, 10% op 869,4-869,65 MHz. Directe berichten, logins en kanalen op een actieve whitelist gaan er nog door. Drops in <code>filter stats air gate</code>. Niet op STM32-boards.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-18',
        title: 'Pakketfilter repeater',
        items: [
          <>De toolbox vraagt deze instellingen alleen op, en stuurt ze alleen, als de firmware ze noemt onder <code>filter stats</code> of in de groepen van <code>filter help</code>.</>,
          <><strong>Hop-limieten zonder scope</strong> (<code>filter hops unscoped &lt;type&gt; &lt;0-64|off&gt;</code>): een tweede hop-limiet per type, alleen voor floods zonder scope. Drops in <code>filter stats unscoped</code>.</>,
          <><strong>Multipart-controle</strong> (<code>filter multipart on|off</code>) en <strong>advertentietijd-controle</strong> (<code>filter advert time on|off|&lt;minuten&gt;</code>): MULTIPART moet de hop-limieten van het gedragen type halen; herhaalde en vooruit gedateerde advertenties worden weggegooid. De tweede regel van <code>filter stats advert</code> toont die drops.</>,
          <><strong>Limieten per gesprek</strong> (<code>filter flow on|off|clear</code>, <code>filter flow &lt;req|conv|group|anon&gt; &lt;burst&gt; &lt;secs&gt;</code>, <code>filter flow direct on|off</code>, <code>filter flow acl &lt;1-16&gt;</code>): een tokenemmer per gesprek, vóór de snelheidslimieten per type. Drops in <code>filter stats flow</code>.</>,
          <><strong>Daglimiet voor kanalen buiten de whitelist</strong> (<code>filter whitelist limit &lt;1-9999&gt;|off</code>, <code>filter whitelist limit hour &lt;0-23&gt;</code>, <code>list</code>, <code>reset</code>): met de whitelist aan mag een kanaal dat er niet op staat toch zoveel groepspakketten per dag sturen; een kanaal dat erover gaat, blijft geblokkeerd tot de dag na de volgende controle. Geteld per hash-byte. Een tweede regel van <code>filter stats whitelist</code> toont het.</>,
          <><strong>Alleen de eerste hops</strong> (<code>filter path first &lt;1-3&gt;|off</code>): vergelijk de geblokkeerde pad-prefixen met de eerste hops van het pad, waar een pakket de mesh binnenkwam, in plaats van met elke hop. De padlijst van de repeater houdt nu 16 prefixen in plaats van 8.</>,
          <><strong>Volledige-sleutelregels</strong> (<code>filter key add &lt;hex 8-16&gt; [secs]</code>, <code>remove</code>, <code>list [from]</code>, <code>clear</code>): blokkeer of rem de advertenties en logins van één node af op zijn volledige publieke sleutel, tot 16 regels. Wordt vóór alle andere regels gecontroleerd, ook voor direct gerouteerde logins. Drops in <code>filter stats key</code>.</>,
          <><strong>Login-sweep en dode doelen</strong> (<code>filter flow sweep &lt;1-8&gt; &lt;minuten&gt;|off</code>, <code>filter flow dead &lt;1-50&gt; &lt;minuten&gt;|off</code>): één sleutel mag per venster maar op zoveel nodes inloggen, en een geflood verzoek zonder antwoord wordt teruggebracht tot één verzoek per periode. Drops in <code>filter stats sweep</code> en <code>filter stats dead</code>.</>,
          <><strong>STM32-repeaters</strong> (wio-e5, wio-e5-mini, RAK3x72, Tiny Relay, Nucleo WL55JC) passen weer in 256 KB flash met een lichter filter: dat laat de limieten per gesprek (met sweep en dead), whitelist, advertentietijd-controle, hop-limieten zonder scope, multipart-controle, volglijst, uitzonderingen, eerste hops en volledige-sleutelregels weg. Die opdrachten antwoorden <code>&lt;name&gt; not supported on this board</code> en ontbreken in <code>filter help</code>; de berichtleeftijd blijft.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-18',
        title: 'Repeater',
        items: [
          <><strong>Pakketfilter: loopcontrole</strong> (<code>filter loop on|off</code>, standaard uit): een doorgestuurde flood waarvan het pad met 2- of 3-byte hashes dezelfde repeater-hash twee keer bevat, heeft een rondje over repeaters gemaakt en wordt weggegooid. Anders dan <code>set loop.detect</code> vangt hij een loop tussen willekeurige repeaters, niet alleen via deze. Drops per pakkettype in <code>filter stats loop</code>. <Doc href={DOCS.packetFilter}>Pakketfilter-referentie</Doc></>,
          <><strong>Pakketfilter: kanaal-whitelist</strong> (<code>filter whitelist on|off|list|add [hash] &lt;#naam|Public|hex-byte&gt;|remove &lt;naam&gt;</code>): aan en niet leeg worden alleen groepstekst en groepsdata op vermelde kanalen doorgestuurd; ook Public alleen als het erop staat. Een privékanaal zet je erop met zijn hash-byte (<code>5A</code> of <code>0x5a</code>). Maximaal 16 kanalen; drops in <code>filter stats whitelist</code>.</>,
          <>De blokkeerlijst van <code>filter channel</code> gooit nu ook groepsdata (GRP_DATA) op een geblokkeerd kanaal weg, niet alleen groepstekst.</>,
          <>Op boards met een LoRa-FEM start <code>set radio.fem.rxgain on|off</code> nu de schatting van de ruisvloer opnieuw, zodat de repeater niet de vloer houdt die hij bij de oude versterking mat. Roomservers, sensoren en companions op FEM-boards doen hetzelfde.</>,
          <>Nog niet op hardware getest.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-12',
        title: 'Repeater, PacketLog & MQTT Observer',
        items: [
          <><strong>De standaarden van <code>dc.gate</code> zijn nu drempel 5% en hysterese 2</strong> (waren 35 en 10), zodat floods tussen regio's al wegvallen ruim voordat de zendtijd per uur opraakt. Nodes die 35 hebben opgeslagen, houden die. De gate staat nog steeds standaard uit.</>,
          <><strong>Kom je van een build van vóór 19 oktober 2026? Geef dan <code>set dc.gate.hyst 2</code></strong>, ook als je <code>dc.gate</code> pas later aanzet. De oude hysterese van 10 blijft bewaard, en met de nieuwe drempel van 5 zouden dichtgezette regio's nooit meer opengaan. Nieuwe nodes hebben hier geen last van.</>,
          <><strong>Pakketfilter</strong>: <code>\s</code> in een afzender- of tekstpatroon staat voor een spatie, tab of regeleinde, ook op companions. <code>filter sender add .&#123;0,64&#125;\s</code> blokkeert namen die op een spatie eindigen. Voorheen was het een gewone <code>s</code>.</>,
          <>Pakketfilter op dev-builds voor repeater en companion: een geblokkeerde pad-prefix van meer dan 2 hex-cijfers laat geen verkeer met 1-byte-paden meer vallen. Voeg ook de prefix van 2 cijfers toe als je dat wel wilt. PacketLog en MQTT Observer deden dit al.</>,
          <>Nog niet op hardware getest.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-05',
        title: 'MQTT Observer',
        items: [
          <>Bijgewerkt met <Doc href="https://github.com/agessaman/MeshCore/tree/observer-firmware">agessaman observer-firmware</Doc>, waar de DMC-observer een fork van is. Op boards met PSRAM kunnen nu <strong>alle 6 MQTT-slots</strong> tegelijk actief zijn (was 5), na een duurtest van 25 uur op een Heltec V4. Zonder PSRAM blijft het 2.</>,
          <>Webconfiguratieportaal: een nieuw beheerderswachtwoord dat de firmware weigert (gelijk aan het gast- of alleen-lezen-wachtwoord) geeft nu een foutmelding in plaats van OK, en <code>get ro.password</code> wordt daar gemaskeerd zoals de andere wachtwoorden.</>,
          <>Nog niet op hardware getest.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-04',
        title: 'Repeater & PacketLog',
        items: [
          <><strong>Mesh-kloksync</strong> (<code>clock mesh</code>, standaard uit): een repeater zonder GPS, NTP of klok met batterij zet zijn klok gelijk met de tijdstempels in ondertekende adverts zodra een quorum van verschillende nodes het eens is (<code>quorum</code> 3-16, <code>window</code> 10-3600 s, <code>timeout</code> 10-1440 min). Een klok die al goed stond, door een beheerder of door GPS is gezet, wordt nooit overschreven: de status toont <code>standby</code>. Een via de mesh gezette klok is aannemelijk, niet gezaghebbend. <Doc href={DOCS.cli}>CLI-commando's</Doc>.</>,
          <><strong>Pakketfilter</strong>: het advertentievenster per afzender gebruikt nu een vaste Bloom-cache van 4 KB voor 2048 afzenders per venster (<code>cache N/2048</code>) en mist nooit een herhaling. Nieuw: <strong>privé-volgkanalen</strong> met sleutel (<code>filter watch add &lt;naam&gt; &lt;32|64 hex&gt;</code>; de sleutel wordt nooit meer getoond), <strong>uitzonderingen</strong> die een afzender langs de afzender- en tekstregels laten (<code>filter allow add|remove|list</code>), een <strong>minimale SNR</strong> om een flood door te sturen (<code>filter snr &lt;dB&gt;|off</code>, in stappen van een kwart dB) en een <strong>patroonsyntax</strong> voor afzender- en tekstregels (<code>[a-z]</code>, <code>x&#123;n,m&#125;</code>, <code>.&#123;n,m&#125;</code>, <code>a|b</code>, <code>$</code>, <code>\c</code>). Nieuwe statistiekonderwerpen <code>allow</code> en <code>snr</code>. <Doc href={DOCS.packetFilter}>Referentie pakketfilter</Doc>.</>,
          <><strong>Stroombesparing bij ontvangen</strong> (<code>set radio.rxps off|1|2|3</code>): op SX1262, SX1268 en LLCC68 slaapt de radio tussen luistervensters die zo zijn gekozen dat een preamble altijd wordt opgevangen. <code>set cpu.freq default|80|160|240</code> stelt de ESP32-klok in. Andere boards antwoorden <code>unsupported</code>. <Doc href={DOCS.rxps}>RX power save</Doc>.</>,
          <><strong>Tweede preset</strong> (<code>radio2</code>, standaard uit): een repeater met één LoRa-chip bezoekt in korte, geplande vensters een tweede preset om daar te luisteren en, naar keuze, adverts en groepskanalen tussen de twee netwerken door te geven. DM's, ACK's, paden en traces gaan nooit over. Het is geen brug: met één radio hoort hij de tweede preset alleen tijdens zijn vensters (zo'n 5% van de tijd), dus adverts komen meestal over maar losse kanaalberichten meestal niet. Tijdens een venster wordt de thuispreset niet gehoord, dus niet voor een backbone-hop.</>,
          <><strong>Fleet-jobs</strong> (<code>fleet</code>, standaard uit): één met Ed25519 ondertekend bericht op een privé fleet-kanaal voert een kort CLI-script uit op veel aangemelde repeaters tegelijk, gekozen op tags, met niveaus per sleutel, bescherming tegen herhalen en optionele acks. <Doc href={DOCS.fleet}>Fleet-referentie</Doc>.</>,
          <><strong>Batterijpoort</strong> (<code>set bat.gate on</code>, standaard uit): onder de afschakelspanning (standaard 3400 mV) stopt de repeater met het doorsturen van verkeer van anderen maar blijft bereikbaar, en hij gaat weer door bij de hervatspanning (standaard 3600 mV). Fleet-acks gaan niet uit zolang hij gestopt is.</>,
          <>USB Setup in deze toolbox heeft voor elk hiervan een paneel. Nog niet op hardware getest.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-04',
        title: 'MQTT Observer',
        items: [
          <>Alle repeaterfuncties van 4 december, gepubliceerd over MQTT. Het <code>filter</code>-onderwerp krijgt <code>totals.snr</code>, <code>totals.allow</code>, <code>snr.min_db</code>, <code>allow[]</code>, <code>watch_private[]</code> (alleen namen, nooit de sleutel) en de blokken <code>clock_mesh</code>, <code>radio2</code>, <code>fleet</code> en <code>battery_gate</code>. Het <code>config</code>-onderwerp krijgt <code>radio.rxps</code>, <code>power.cpu_freq</code>/<code>cpu_mhz</code>, <code>clock_mesh</code>, <code>radio2</code>, <code>fleet.enabled</code> en <code>battery_gate</code>; fleet-sleutels en het kanaalgeheim worden nooit gepubliceerd. <Doc href={DOCS.packetFilter}>Referentie pakketfilter</Doc>.</>,
          <>SNMP: de batterijpoort onder <code>.11.1</code>-<code>.11.7</code> (alleen repeater).</>,
          <>Observer-builds weigeren <code>cpu.freq 80</code>: wifi, TLS en de webconfig hebben 160 MHz of meer nodig. Zodra een NTP-server heeft geantwoord, trekt mesh-kloksync zich terug (<code>standby (NTP)</code>).</>,
          <>Nog niet op hardware getest.</>,
        ],
      },
      {
        version: 'v1.19.0',
        date: '2026-12-04',
        title: 'Alle DMC-branches',
        items: [
          <>Stabiele release op upstream MeshCore <strong>v1.19.0</strong>: Repeater, PacketLog-repeater, MQTT-repeater, MQTT-room-server en companion-filter. Companion Observer v1.19.0 is een pre-release. In de Flasher staan ze als <strong>1.19.0 (stabiel)</strong>.</>,
          <>Boards: Repeater en PacketLog elk 103, MQTT-repeater en MQTT-room-server elk 35, companion-filter 115, Companion Observer 5.</>,
          <>De dev-wijzigingen van 1 tot en met 3 december zitten erin: upstream v1.19.0 (alleen-lezen-wachtwoord, de GPS- en schermcommando's van de companion, Heltec MeshPocket V2), het pakketfilter dat geblokkeerde kanalen aan hun sleutel herkent met de bijbehorende fixes, en de <strong>hardware-watchdog voor nRF52</strong> die de dev-builds van 3 december nog misten. De MQTT-builds hebben daarnaast de observer-wijzigingen van 1 en 3 december: de adrescontrole bij pull-OTA, <code>radio.watchdog</code> op room-servers, de fix voor <code>timezone.offset</code> en de inhaalslag met agessaman observer-firmware.</>,
          <>Niet in deze release: de dev-functies van 4 december (mesh-kloksync, de uitbreidingen van het pakketfilter, stroombesparing bij ontvangen, tweede preset, fleet-jobs, batterijpoort). Die blijven voorlopig in het dev-kanaal.</>,
          <>Companion-filter: het ontvangstfilter staat uit tot <code>filter on</code>. Kom je van Meshcomod, flash dan de App update in plaats van de Full flash, zodat de instellingen blijven staan.</>,
          <>Releases: <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-v1.19.0">Repeater</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-packetlog-v1.19.0">PacketLog</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-mqtt-v1.19.0">Repeater MQTT</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-room-server-mqtt-v1.19.0">Room Server MQTT</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-companion-v1.19.0">Companion Filter</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-companion-observer-v1.19.0">Companion Observer</Doc>.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-03',
        title: 'Alle DMC-branches',
        items: [
          <>Upstream MeshCore <strong>v1.19.0</strong> samengevoegd in <code>dmc-dev</code>, <code>dmc-observer-dev</code> en <code>dmc-dev-packetlog</code>. De rollende dev-builds zijn erop opnieuw gebouwd en staan als <strong>1.19.0.1-dev</strong> in de Flasher. <Doc href="https://blog.meshcore.io/2026/12/03/release-1-19-0">Upstream release notes</Doc>.</>,
          <>Nieuw van upstream: een <strong>alleen-lezen-wachtwoord</strong> voor repeaters en sensoren (<code>set ro.password</code>; zonder waarde wist het het wachtwoord). Gast- en alleen-lezen-logins worden nooit opgeslagen en kunnen opgeslagen logins niet uit de lijst drukken, en het admin-, gast- en alleen-lezen-wachtwoord moeten allemaal verschillen. Sensoren volgen nu ook <code>guest.password</code>.</>,
          <>Ook van upstream: de companion-CLI krijgt de GPS-opdrachten, <code>adc.multiplier</code>, <code>ble.name</code>, <code>buzzer</code> en de <code>ui.*</code>-scherminstellingen. Nieuw bord: <strong>Heltec MeshPocket V2</strong> in de repeater-, PacketLog- en companion-filter-builds.</>,
          <>nRF52-companions en -repeaters krijgen een <strong>hardware-watchdog</strong>: een node die 30 seconden hangt, herstart zichzelf in plaats van te wachten tot iemand op reset drukt. Een companion die vastloopt op een beschadigd <code>/adv_blobs</code>-bestand maakt het opnieuw aan; loopt hij daarna weer vast, dan slaat hij het bestand over tot de stroom er helemaal af is geweest, zodat alleen het delen en exporteren van de opgeslagen advertentie van een contact niet meer werkt. Samengevoegd op 3 december, na de dev-builds van die dag: het komt met de volgende dev-build.</>,
          <>Nog niet op hardware getest.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-03',
        title: 'MQTT Observer',
        items: [
          <>Bijgewerkt met agessaman observer-firmware. Telemetrie-abonnementen zijn robuuster: een te kort record kan niet meer buiten zijn buffer lezen of schrijven, luchtvochtigheid wordt met de juiste grootte gelezen (die verschoof elke waarde erna), en de sensormeting van elke 60 seconden pauzeert niet meer als de klok wordt teruggezet.</>,
          <>Het webconfiguratieportaal haalt WCAG AA-contrast in donkere en lichte weergave, met hulptekst van minstens 12 px. ThinkNode M7: zonder ethernetkabel valt het opstarten nu na 0,75 s terug op wifi in plaats van na 8 s.</>,
          <>Twee nieuwe broker-presets (44 in totaal).</>,
          <><strong>Fix:</strong> <code>set timezone.offset</code> sloeg 0 op voor een negatieve waarde als <code>-5</code>, en maakte van 268 een 12. Het neemt nu hele uren van -12 tot +14 met een optioneel teken; andere invoer geeft een foutmelding en laat de instelling ongemoeid.</>,
          <>De CLI-documentatie geeft de juiste standaardwaarden voor de ventilator van de T-Beam 1W: <code>fan.lo</code> 30 en <code>fan.hi</code> 36 °C (er stond 45 en 60). <Doc href={DOCS.cli}>CLI-opdrachten</Doc>.</>,
          <>Nog niet op hardware getest.</>,
        ],
      },
      {
        version: 'v1.18.0.1 · dev',
        date: '2026-12-01',
        title: 'Pakketfilter',
        items: [
          <><strong>Geblokkeerde kanalen worden aan hun sleutel herkend</strong>: <code>filter channel add</code> vergeleek alleen de kanaal-hash van één byte, waardoor elk geblokkeerd kanaal ook ongeveer 1 op 256 andere kanalen liet vallen. Nu wordt ook de kanaalsleutel gecontroleerd. Kanalen die met oudere firmware zijn opgeslagen, krijgen dit na de update. <code>filter channel add hash &lt;naam&gt;</code> houdt de oude vergelijking; <code>filter channel list</code> markeert die kanalen, bijv. <code>#test (5c hash)</code>. <Doc href={DOCS.packetFilter}>Referentie pakketfilter</Doc>.</>,
          <><strong>Fix:</strong> de malformed-scan laat geen privékanalen meer vallen waarvan de hash-byte toevallig gelijk is aan die van Public.</>,
          <><strong>Fix:</strong> de snelheidslimiet voor groepstekst wordt als laatste toegepast, zodat verkeer dat al wegvalt door de kanaallijst, de leeftijdsgrens of de regels het budget van de andere kanalen niet meer opmaakt.</>,
          <><strong>Fix:</strong> <code>filter hops</code>, <code>rate</code> en <code>hash</code> weigeren getallen buiten het bereik in plaats van ze af te kappen (<code>filter hops 3 300</code> sloeg 44 op), en <code>filter malformed</code> geeft antwoord op een verkeerd argument.</>,
          <><strong>Fix:</strong> kanaalnamen van meer dan 31 tekens worden geweigerd. Eerder werden ze afgekapt; een afgekapt opgeslagen naam blijft zo staan, dus verwijder die en voeg de juiste toe.</>,
          <>De statistieken (<code>filter stats channel|path|sender|text</code>, <code>filter count</code>) hebben nu een spatie na elke komma. Dat geldt ook voor het companion-filter.</>,
          <>Nog niet op hardware getest.</>,
        ],
      },
      {
        version: 'v1.18.0.1 · dev',
        date: '2026-12-01',
        title: 'MQTT Observer',
        items: [
          <><strong>Pull-OTA</strong> accepteert alleen een image van dezelfde server, via https en onder het firmware-pad van het eigen kanaal. Al het andere geeft <code>ERR: manifest file URL not allowed</code>. Een eigen <code>OTA_MANIFEST_BASE_URL</code> moet eindigen op <code>/v</code>, met de images onder <code>/fw/</code> ernaast.</>,
          <><strong>Fix:</strong> <code>set radio.watchdog</code> werkt nu op room-servers; het antwoordde OK maar bleef op 5 minuten staan. <strong>Een daar eerder ingestelde waarde gaat na de update gelden</strong>, ook <code>0</code> (uit).</>,
          <>De handleiding legt wifi-verbreekreden 2 (<code>auth expired</code>) uit: probeer <code>set wifi.txpower 20</code>. <Doc href={DOCS.mqttImpl}>MQTT-implementatiegids</Doc>.</>,
          <>Nog niet op hardware getest.</>,
        ],
      },
      {
        version: 'v1.18.0.1',
        date: '2026-11-23',
        title: 'Alle DMC-branches',
        items: [
          <>Pre-release van alle zes DMC-sets: Repeater, PacketLog-repeater, MQTT-repeater, MQTT-room-server, companion-filter en Companion Observer. LilyGo T3 STM32-borden zitten er niet bij: de firmware past niet meer.</>,
          <>Boards: Repeater en PacketLog elk 102, MQTT-repeater en MQTT-room-server elk 35, companion-filter 114, Companion Observer 5. De wijzigingen uit het dev-kanaal hieronder zitten erin.</>,
          <>Upstream MeshCore <code>dev</code> samengevoegd: de schermcode van companions, repeaters en room-servers is opnieuw ingedeeld, repeaters kunnen sensortelemetrie versturen en RAK-borden zetten de klok gelijk met een I2C-GPS.</>,
          <>Releases: <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-v1.18.0.1">Repeater</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-packetlog-v1.18.0.1">PacketLog</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-mqtt-v1.18.0.1">Repeater MQTT</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-room-server-mqtt-v1.18.0.1">Room Server MQTT</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-companion-v1.18.0.1">Companion Filter</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-companion-observer-v1.18.0.1">Companion Observer</Doc>.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-22',
        title: 'Companion Observer (nieuw)',
        items: [
          <>Nieuwe <strong>Companion Observer</strong>-firmware: een wifi-companion-radio en een MQTT-observer in één image. De MeshCore-app verbindt via wifi (TCP-poort 5000) terwijl gehoorde pakketten naar de MQTT-brokers gaan. Borden: Heltec V3, Heltec V4, Heltec V4 expansion kit, Xiao S3 WIO en Waveshare S3 LR1121 (<code>*_companion_observer_wifi</code>). <Doc href={DOCS.compObs}>Companion Observer-handleiding</Doc>.</>,
          <>Instellen gaat met dezelfde opdrachten als bij de repeater-observer (<code>set wifi.ssid</code>, <code>set mqtt1.preset</code>, <code>set mqtt.iata</code>, ...) via de USB-seriële console, de opdrachtregel in de app of remote admin. Hij deelt <code>/mqtt.json</code> en de node-identiteit met de repeater-observer, dus bij heen en weer flashen blijven brokers, wifi, IATA en publieke sleutel behouden. Nadat de companion zijn instellingen heeft opgeslagen, start een teruggeflashte repeater met zijn eigen instellingen op de build-standaard, <strong>inclusief het admin-wachtwoord</strong>: stel dat opnieuw in.</>,
          <>Bevat het DMC-<strong>ontvangstfilter</strong> (<code>filter ...</code>). Dat verandert alleen wat de app toont en wat herhaald wordt; de observer uploadt nog steeds elk gehoord pakket. <Doc href={DOCS.companionFilter}>Referentie companion-filter</Doc>.</>,
          <>Niet aanwezig: pull-OTA, SNMP, het webportaal, storingsmeldingen, MQTT-self-heal en buurpublicatie. Heltec V3 (geen PSRAM) is beperkt tot 150 contacten en 2 MQTT-slots; borden met PSRAM houden 350 contacten.</>,
          <>Builds melden <code>vX.Y.Z[-dev]-dutchmeshcore.nl-comp-obs-&lt;hash&gt;</code>. Releases: de rollende <code>dmc-companion-observer-dev</code> en <code>dmc-companion-observer-vX.Y.Z</code>, te flashen vanuit de nieuwe groep <strong>DutchMeshCore Companion Observer Firmware</strong> in de Flasher zodra de eerste gebouwd is. <strong>Nog niet op hardware getest.</strong></>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-22',
        title: 'MQTT Observer',
        items: [
          <>Bijgewerkt met agessaman observer-firmware. Nieuwe optionele <strong>self-heal</strong> (<code>set mqtt.selfheal on</code>): als MQTT vastzit in een toestand die alleen een herstart oplost, stuurt de node een melding en herstart hij een minuut later, met na elke self-heal-herstart een langere wachttijd. <code>get mqtt.selfheal</code> toont de laatste oorzaak.</>,
          <><strong>Crashrapporten</strong>: na een crash toont <code>get crash</code> de taak en backtrace uit de core dump in flash, en het volgende gepubliceerde MQTT-statusbericht draagt hem één keer mee; <code>clear crash</code> wist hem. Statusberichten melden ook <code>heap_min</code> en <code>reset_reason</code>, en <code>get mqtt.stacks</code> toont de vrije stack per MQTT-taak.</>,
          <>ESP32-S3-observers zonder PSRAM gebruiken een kleinere TLS-zendbuffer (4 KiB in plaats van 16), ongeveer 12 KiB minder intern RAM per broker.</>,
          <>Nieuw: <code>set mqtt.breaker.interval</code> (10-30 min, standaard 30): hoe vaak een slot dat het herverbinden heeft opgegeven zijn broker opnieuw probeert.</>,
          <>Buurpublicatie: de nieuwe standaard <code>mqtt.neighbors auto</code> stuurt de tabel alleen naar slots waarvan de preset erom vraagt, en <code>set mqttN.neighbors auto|on|off</code> overschrijft dat per slot. Nodes die de instelling nooit wijzigden of op off hadden staan, gaan naar <code>auto</code>.</>,
          <>Wifi kiest het sterkste accesspoint als er meerdere dezelfde SSID delen, DNS-lookups lopen nu op de lwIP-thread, en het webportaal kan poort 80 direct na een stop weer openen. Nieuwe broker-presets <code>comchan</code> en <code>virginiamesh</code> (42 in totaal). <Doc href={DOCS.mqttImpl}>MQTT-implementatiegids</Doc>.</>,
          <><strong>Fix:</strong> op companion-builds van de observer-branch gingen filterregels in <code>/cfilter.json</code> verloren bij een herstart, omdat de strengere JSON-parser hun sleutels van alleen cijfers weigerde. Opgelost.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-15',
        title: 'Alle DMC-branches',
        items: [
          <>Upstream MeshCore <code>dev</code> samengevoegd voor twee beveiligingsfixes: een remote CLI-opdracht (zoals een <code>regions</code>-query met prefix) kon voorbij de antwoordbuffer schrijven en een repeater, room server of sensor laten crashen, en de MicroNMEA-GPS-parser kon voorbij zijn buffer lezen.</>,
          <>Ook van upstream: herziene GPS-afhandeling (updateperiode, fence, time-out voor de eerste fix), mDNS, een crashbeveiliging in de companion en de CC310-mutex-workaround.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-04',
        title: 'Alle DMC-branches',
        items: [
          <><code>filter age</code> laat nu ook berichten vallen die te ver in de <strong>toekomst</strong> gedateerd zijn, met dezelfde grens in beide richtingen: met <code>filter age 60</code> valt alles weg dat meer dan een uur achter of voor de klok ligt. Spam die dagen vooruit gedateerd was, kwam er eerst doorheen. Geldt voor het repeaterfilter en het companion-filter. Een afzender wiens klok meer dan de grens voorloopt, valt nu ook weg.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-01',
        title: 'Alle DMC-branches',
        items: [
          <>ESPAsyncWebServer bijgewerkt naar 3.11.2 voor twee kwetsbaarheden in de multipart-parser (CVE-2026-54571, CVE-2026-62966) op het OTA-uploadpad van de webserver (<code>start ota</code>).</>,
          <>Observer: <strong>IPv6</strong> op het wifi-station. MQTT verbindt eerst via IPv6 en valt 15 min terug op IPv4 na twee mislukte verbindingen. <code>set wifi.ipv6 on|off</code> (standaard on); <code>get link.status</code> toont het IPv6-adres. DNS komt nog via DHCPv4. Nog niet getest op een IPv6-netwerk.</>,
          <>Observer: bijgewerkt met agessaman observer-firmware: <code>set wifi.txpower 2-20|default</code> (limiet voor het wifi-zendvermogen), een regiocode per slot met <code>set mqttN.iata</code>, en de presets <code>sacmesh</code> en <code>upstatemesh</code>.</>,
          <>Observer-<strong>fix</strong>: <code>set mqttN.extras</code> blijft nu echt bewaard na een herstart (de fix van 2026-10-19 miste dit). Keuzes van vóór deze build zijn nooit opgeslagen, dus stel ze opnieuw in.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-10-19',
        title: 'Alle DMC-branches',
        items: [
          <><strong><code>dc.gate</code> meet nu de echte TX-duty-cycle</strong>: het deel van de kloktijd dat de repeater de afgelopen 60 seconden zond, niet een deel van het duty-cycle-budget. De standaarddrempel gaat van 70 naar <strong>35</strong> (hysterese blijft 10, dus regio's heropenen onder 25%). <strong>Na de update begint de drempel op 35</strong>: een waarde die op een eerdere build is ingesteld was een budgetpercentage en wordt niet overgenomen, dus controleer <code>get dc.gate.thresh</code> als je hem had aangepast. Op een 1%-subband is 10-15 een betere drempel.</>,
          <>Floods met transportcode 0 volgen nu <code>region denyf *</code>, <code>flood.max.unscoped</code> en <code>dc.gate</code>, net als floods zonder scope. Eerder kon een aangepaste client met code 0 daaromheen.</>,
          <><strong>Packet filter</strong>: <code>filter on</code> past de standaard-rate-limits nu direct toe op een repeater die nooit filterinstellingen heeft opgeslagen, en <code>filter reset</code> zet nu ook de actieve limieten terug.</>,
          <><strong>SenseCAP Solar P1-Pro</strong> (repeater, room server, companion): de GPS gaat eenmalig standaard aan, ook na een OTA-update; een latere <code>gps off</code> blijft staan. Niet op de MQTT-observer-branch.</>,
          <>Observer: <code>set mqtt.config</code>, <code>mqtt.filter.interval</code> en <code>mqttN.extras</code> blijven nu bewaard na een herstart.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-10-15',
        title: 'Alle DMC-branches',
        items: [
          <>Upstream MeshCore <strong>v1.18.0</strong> samengevoegd in <code>dmc-dev</code>, <code>dmc-observer-dev</code> en <code>dmc-dev-packetlog</code>. De doorlopende dev-builds zijn hierop opnieuw gebouwd en staan als <strong>1.18.0-dev</strong> in de Flasher. <Doc href="https://blog.meshcore.io/2026/10/15/release-1-18-0">Upstream-releasenotes</Doc>.</>,
          <>Nieuwe upstream-commando's <code>power</code> (status van batterij en voeding) en <code>gps diag</code>.</>,
          <><strong>RAK3112</strong>-fixes: octal PSRAM ingeschakeld, uitlezing van de batterijspanning gecorrigeerd, overgebleven Heltec V3-pinnen verwijderd.</>,
          <>Observer: bijgewerkt naar agessaman observer-firmware. <strong>ThinkNode M7</strong> gebruikt nu bij voorkeur zijn ingebouwde Ethernet met wifi als terugval (<code>get link.status</code> / <code>link.diag</code> / <code>link.dns</code>), nieuw <code>set mqtt.advert.verify on|off</code> om advertenties met een ongeldige handtekening over te slaan, <code>stop ota</code> om een inactieve handmatige OTA-sessie te beëindigen, strengere controle van NTP-antwoorden en drie nieuwe broker-presets (<code>ntxmesh</code>, <code>bsmesh</code>, <code>marwoj</code>).</>,
          <><code>ota branch</code> noemt de kanalen nu <strong>prod</strong> / <strong>beta</strong>; <code>stable</code> en <code>dev</code> blijven werken als alias. T-Beam 1W-builds krijgen ventilatorbediening (<code>get fan</code>, <code>set fan on|off|auto</code>, <code>fan.lo</code> / <code>fan.hi</code>).</>,
          <>PacketLog: seriële pakketlogging ingeschakeld op de Waveshare S3 LR1121-repeater en room-server.</>,
        ],
      },
      {
        version: 'v1.17.1-dev · Repeater & PacketLog',
        date: '2026-10-14',
        title: 'Repeater (dev-kanaal)',
        items: [
          <>Nieuwe doorlopende <strong>dev-prereleases</strong> voor de gewone DMC-repeater en de PacketLog-builds, naast het dev-kanaal van de MQTT-observer. Flash de <strong>1.17.1-dev</strong>-builds via de groepen DutchMeshCore Firmware en PacketLog in de Flasher. <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-dev">Release: dmc-repeater-dev</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-packetlog-dev">dmc-repeater-packetlog-dev</Doc>.</>,
          <>Dev-builds melden hun versie als <code>v1.17.1-dev-dutchmeshcore.nl-&lt;hash&gt;</code> (nieuwe <code>DMC_CHANNEL</code>-buildmarkering); stabiele builds blijven ongewijzigd.</>,
          <>Uitbreidingen van het <strong>pakketfilter</strong>: <code>filter dryrun</code> (drops tellen maar wel doorsturen), een <strong>advertentievenster</strong> per afzender (<code>filter advert &lt;uren&gt;</code>), geblokkeerde <strong>pad-prefixen</strong> (<code>filter path</code>), <strong>afzender- en tekstregels</strong> die een bot blokkeren, afremmen of doseren (<code>filter sender</code> / <code>filter text</code>, leesbare kanalen via <code>filter watch</code>), een <strong>maximale berichtleeftijd</strong> (<code>filter age</code>) en statistieken over bespaarde zendtijd (<code>filter stats air</code>). <Doc href={DOCS.packetFilter}>Referentie pakketfilter</Doc>.</>,
          <><code>set dc.gate</code> accepteert nu <code>on</code> / <code>off</code> (en weigert andere waarden in plaats van stil uit te schakelen), en de documentatie vermeldt nu dat de <code>dc.gate</code>-drempel een deel van het <strong>duty-cycle-budget</strong> is, niet van de kloktijd.</>,
        ],
      },
      {
        version: 'v1.17.1.01',
        date: '2026-09-11',
        title: 'Repeater',
        items: [
          <>Alle DMC-repeaterfuncties samengebracht op <code>dmc-dev</code> bovenop upstream <code>dev</code>: drop-<strong>statistieken</strong> van het filter (<code>filter stats</code>) en de <strong>zachte grens</strong> voor snelheidslimieten (<code>filter rate &lt;type&gt; &lt;limiet&gt; &lt;secs&gt; [soft]</code>).</>,
          <><strong>Duty-cycle-regiogating</strong> (<code>dc.gate</code>) is niet langer alleen voor de observer: de gewone repeater heeft het ook.</>,
          <>Nieuw <code>set dutycycle auto</code> (de standaard): de limiet volgt de ingestelde frequentie volgens de ETSI-tabel voor 863-870 MHz, bijv. 10% op 869,4-869,65 MHz.</>,
        ],
      },
      {
        version: 'v1.17.1-dev',
        date: '2026-09-14',
        title: 'MQTT Observer (dev-kanaal)',
        items: [
          <>Nieuwe doorlopende <strong>dev-prerelease</strong> van de MQTT Observer-firmware, gebaseerd op upstream MeshCore <strong>v1.17.1</strong> (<code>dmc-observer-dev</code>). Flash de nieuwe <strong>1.17.1-dev</strong>-builds via de <strong>DutchMeshCore-MQTT-Firmware</strong>-groep in de Flasher. <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/observer-mqtt-dev">Release: observer-mqtt-dev</Doc>.</>,
          <>Nieuw commando op het apparaat <code>ota branch [stable|dev|default]</code>: wissel tijdens runtime het OTA-kanaal waarvan een node updates haalt (bewaard, zonder opnieuw te flashen). Een node die vanaf het dev-kanaal is geflasht blijft dev-updates ontvangen totdat je hem terugzet met <code>ota branch stable</code>.</>,
          <>Het dev-kanaal wordt geserveerd vanaf <code>ota.dutchmeshcore.nl</code> en is een <strong>doorlopende</strong> tag (assets worden ter plekke vervangen), dus builds melden hun versie als <code>v1.17.1-dev-…-observer-mqtt-&lt;hash&gt;</code>.</>,
        ],
      },
      {
        version: 'v1.17.1 · PacketLog',
        date: '2026-08-19',
        title: 'Repeater PacketLog',
        items: [
          <>Nieuwe <strong>DutchMeshCore Repeater PacketLog</strong>-builds: de DMC-repeater-firmware met per-pakket RX/TX-logging (<code>MESH_PACKET_LOGGING</code>) naar de USB-seriële console, voor alle 88 repeater-boards. Laat een externe tool – zoals een <strong>MC-naar-MQTT</strong>-bridge of logger – live pakketdata via serieel inlezen, zonder de MQTT-stack op het apparaat. <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-packetlog-v1.17.1">Release: dmc-repeater-packetlog-v1.17.1</Doc>.</>,
          <>Gebouwd op de niet-MQTT <code>dmc-dev</code>-basis, dus het runtime <strong>packetfilter</strong> (<code>filter</code>-CLI) is inbegrepen. Companion- en room-server-builds zijn ongewijzigd. Flash het via de nieuwe <strong>DutchMeshCore-PacketLog-Firmware</strong>-groep in de Flasher.</>,
        ],
      },
      {
        version: 'v1.17.1',
        date: '2026-08-14',
        title: 'MQTT Observer',
        items: [
          <>Upstream MeshCore <strong>v1.17.1</strong> samengevoegd in de observer-branch, zodat nodes nu <code>v1.17.1</code> als versie melden (voorheen kon je alleen aan de commit-hash zien dat een build de nieuwste was). <Doc href={DOCS.branch}>Branch: dmc-observer-dev</Doc>.</>,
          <><strong>Fix voor scoped-reply-routing</strong>: antwoorden worden niet meer verworpen wanneer <code>flood.max.unscoped</code> laag is.</>,
          <>Nieuw commando <code>radio.fem.txgain on|off</code>, en een fix zodat <code>radio.fem.rxgain</code> bewaard blijft, voor boards met een regelbare FEM-PA (Station G3). De toolbox USB-instellingen beheren beide al.</>,
          <>Overige upstream-fixes samengevoegd: nRF52-radio-entropie gecombineerd met de CC310-hardware-RNG, plus pin-fixes voor Heltec T1, Heltec MeshPocket en LilyGo T-Echo Lite.</>,
        ],
      },
      {
        version: 'v1.17.0',
        date: '2026-08-12',
        title: 'MQTT Observer',
        items: [
          <>Opnieuw opgebouwd op upstream MeshCore <strong>v1.17.0</strong> als samenvoeging van de observer-firmware en de DutchMeshCore-fork (branding, boards, CI). <Doc href={DOCS.branch}>Branch: dmc-observer-dev</Doc>.</>,
          <>MQTT observer-bridge: tot 6 broker-slots, 35 ingebouwde broker-presets en publiceren van status / packets / raw / TX / RX. <Doc href={DOCS.mqttImpl}>MQTT-implementatiegids</Doc>.</>,
          <><strong>Packetfilter per broker</strong>: een allowlist per slot van MeshCore-payloadtypes (<code>set mqttN.filter all|none|list</code>), zodat elke broker een andere packetmix kan ontvangen. <Doc href={DOCS.brokerFilter}>Referentie packetfilter per broker</Doc>.</>,
          <><strong>Buurontdekking</strong>: publiceer de zero-hop buurtabel (SNR, laatst gehoord, regio-scopes) naar het <code>neighbors</code>-topic, eenmalig (<code>discover.scopes</code>) of periodiek (<code>mqtt.neighbors</code>). <Doc href={DOCS.neighbours}>Referentie buurontdekking</Doc>.</>,
          <><strong>Repeater-packetfilter</strong> (RF): blokkeer geflooded packets op hop-aantal, snelheid per type, kanaal, path-hash-grootte en misvormde groepsberichten. <Doc href={DOCS.packetFilter}>Referentie packetfilter</Doc>.</>,
          <><strong>WebConfig</strong> captive-portal op het apparaat, radio-watchdog, SNMP-agent en storingsmeldingen.</>,
          <>Pull-gebaseerde <strong>OTA</strong> gericht op DutchMeshCore-releases (<code>ota.dutchmeshcore.nl</code>); standaard broker-slots <code>dutchmeshcore-1</code> / <code>dutchmeshcore-2</code> / <code>meshcore-analyzer-eu</code>, tijdzone Europe/Amsterdam.</>,
          <>Heltec Wireless Tracker v1.1-fixes (ST7735 HSPI-guard, PA-power-guard, active-high VEXT) en ondersteuning voor niet-PSRAM-boards (3 MQTT-slots, krappe-heap-afstemming).</>,
          <>De nieuwste upstream board- en radio-fixes samengevoegd: Heltec T096-pinnen, T-Echo Card TCXO, ProMicro-pinmap, T-Beam Supreme S3 display-herstel, Station G3 externe FEM-prefs, LR2021 preamble / IRQ-timeout.</>,
          <>Volledige CLI-referentie voor elk commando. <Doc href={DOCS.cli}>CLI-commando's</Doc>.</>,
        ],
      },
    ],
    toolbox: [
      {
        version: 'Verouderde informatie verbeterd',
        date: '2027-01-02',
        items: [
          <><a href="#/mqtt-cli">MQTT CLI</a>: een slot wordt eerst leeggemaakt voordat zijn preset naar een ander gaat, want de firmware weigert een preset die in twee slots staat. Zonder luchthavencode komt er geen <code>XXX</code>-regel meer, en onvolledige regels gaan niet mee met Alles kopiëren. Twee broker-presets toegevoegd.</>,
          <><a href="#/cli-wiki">CLI Wiki</a>: clock mesh, batterijpoort, radio2, fleet en de allow- en SNR-regels staan nu als uitgebracht in v1.19.0.1. Ongeveer vijftig uitleggen zeggen preciezer wat een commando doet, en het alleen-lezen-wachtwoord is toegevoegd.</>,
          <><strong>Regiogating</strong>: een repeater die is bijgewerkt vanaf v1.18.0.1 of v1.19.0 houdt de oude waarden 35 en 10. Zet ze zelf op 5 en 2.</>,
          <>Filterpagina's: de grenzen die standaard gelden, het langste patroon, en wat op de stabiele companion nog niet werkt. Het drukke voorbeeld verhoogt de hoplimiet voor directe berichten niet meer.</>,
          <>Aan de slag noemt beide DMC-companion-builds en de radio-instelling die je eerst moet wijzigen.</>,
        ],
      },
      {
        version: "Filtercommando's om te kopiëren, en uploads die zeggen wat er gebeurde",
        date: '2027-01-02',
        items: [
          <>Nieuwe pagina <a href="#/filter-commands">Meest gebruikte filtercommando's</a>: kopieer een commando op wat je wilt doen, zoals een bot blokkeren of iemand afremmen. Bij elk staat op welke firmware het werkt en hoe je het terugdraait, met een tabel van alle patroontekens.</>,
          <><strong>Filtersjablonen</strong> en <strong>Instellingen delen</strong> nemen nu elkaars bestanden aan, en een back-up van USB-instellingen. Naam, auteur en firmware zijn niet meer verplicht.</>,
          <>Kan iets uit een bestand niet gebruikt worden, dan noemt de pagina het met de reden, in plaats van het stil weg te laten.</>,
          <>Versturen naar een radio gaat door na een commando zonder antwoord. Daarna wordt de radio opnieuw gelezen en zie je precies wat er ontbreekt. Opnieuw proberen stuurt alleen dat.</>,
          <>Na een import met eerst een dry run zegt de pagina dat het filter nog niets blokkeert, met een knop om dry-run uit te zetten.</>,
          <>De filterpagina's noemden veel functies een dev-build terwijl ze in de stabiele v1.19.0 of v1.19.0.1 zitten. Dat is verbeterd.</>,
        ],
      },
      {
        version: 'filter echo op de pagina\'s voor het companionfilter',
        date: '2027-01-02',
        items: [
          <>De pagina <strong>Filter CLI</strong> heeft de nieuwe instelling als je Companion kiest, en de filtergids en opdrachtenlijst leggen hem uit. Overal staat erbij wat hij niet doet en wat je kunt missen. Hij zit niet in filtersjablonen: iedereen zet hem zelf aan.</>,
        ],
      },
      {
        version: 'Filtersjabloon voor companions: de nieuwste Nederlandse spam',
        date: '2027-01-01',
        items: [
          <>Nieuw sjabloon <strong>Spam op de Nederlandse kanalen, langere regels</strong>. De spam gebruikt nu andere namen: van de spam van 28 tot en met 31 december verborg het bestaande sjabloon 26%, het nieuwe 55%. Het verbergt ook minder berichten van mensen (0,14% in plaats van 0,26%), maar ook minder herhaalde kopieën (91% in plaats van 93%). Bijna de helft van de nieuwste spam komt er nog door.</>,
          <>Het heeft companion-firmware van 31 december 2026 of later nodig, en past niet op STM32. Gebruik je het bestaande sjabloon? Kies er dan voor om eerst je regels te wissen.</>,
        ],
      },
      {
        version: 'Foto\'s via het mesh: 14 foto\'s, twee groottes',
        date: '2026-12-31',
        items: [
          <>De pagina <a href="#/mesh-photos">Foto's via het mesh</a> ging over één foto: de grootste die we kennen. We hebben nu de hele geschiedenis van de EU MeshCore Analyzer doorzocht en er 14 gevonden, van 12 afzenders. De pagina toont een middelgrote foto naast de grote, en in de rekenhulp kun je kiezen. Een middelgrote foto kost op SF7 evenveel zendtijd als 54 gewone berichten, de grote 96.</>,
          <>Het sjabloon <strong>MeshWave-foto's blokkeren</strong> gooit nu ook de kortste stukjes van een foto weg. Gebruik je het al? Laad het dan opnieuw. Vier van de 14 foto's stonden niet op Public: de pagina legt uit hoe je repeater ook een ander kanaal leest.</>,
          <>Ook nieuw: een meting op een echte repeater. Door één foto kwam die in één minuut op 15% zendtijd, tegen 1,5% gemiddeld die dag.</>,
        ],
      },
      {
        version: 'Companion met webpagina: meer over elk pakket',
        date: '2026-12-31',
        items: [
          <>Nieuwe bestanden van de <a href="#/companion-web-test">testfirmware</a>. Klik op de pagina Pakketten op een pakket en je ziet de frequentiefout: hoe ver naast de frequentie van je radio het is verstuurd. Lange pakketten staan er nu ook bij. Op de filterpagina passen tot 64 regels voor afzenders en 64 voor teksten, in plaats van 8. In de demo zit het allemaal.</>,
        ],
      },
      {
        version: 'Nieuwe pagina: foto\'s via het mesh',
        date: '2026-12-31',
        items: [
          <>De nieuwe pagina <a href="#/mesh-photos">Foto's via het mesh</a>, onder Handleidingen, laat zien wat één foto van de app MeshWave kost: evenveel zendtijd als 96 gewone berichten, op elke repeater die hem doorgeeft. Met een geanimeerd mesh, een rekenhulp, wat de limiet van 10% betekent en wat je eraan kunt doen.</>,
          <>Met een schakelaar zie je alles op SF7 (Nederland) of SF8 (het grootste deel van Europa). Op SF8 kost één foto 89 seconden zendtijd in plaats van 33, en passen er maar drie foto's per uur in de 10%.</>,
        ],
      },
      {
        version: 'Filtersjabloon: MeshWave-foto\'s',
        date: '2026-12-31',
        items: [
          <>Nieuw sjabloon <strong>MeshWave-foto's blokkeren</strong>. De app MeshWave stuurt een foto via het Public-kanaal als een reeks tekstberichten: meer dan 50 voor één kleine foto, waarvan sommige door 62 repeaters zijn doorgegeven. Het sjabloon gooit die weg met twee tekstregels.</>,
          <>Gewone berichten van MeshWave-gebruikers komen erdoor. In 23 uur Public-verkeer (10.496 berichten) vonden de regels alleen de fotoberichten. Foto's in privékanalen en directe berichten zijn niet te herkennen.</>,
        ],
      },
      {
        version: 'Frequentieafwijking in de MQTT-berichten',
        date: '2026-12-31',
        items: [
          <>De <a href="#/mqtt-cli">MQTT-pagina</a> beschrijft het nieuwe veld <code>freq_error</code>, <code>mqttN.freqerror</code> staat in de commandolijst, en de demo van de <a href="#/observer-settings">instellingenpagina</a> heeft de instelling ook.</>,
        ],
      },
      {
        version: 'Nieuwe pagina: test mee met de ontvangstfix 0x8A3',
        date: '2026-12-29',
        items: [
          <>Testfirmware voor radio's met een SX1262, voor 57 borden. Die zou minder zwakke pakketten moeten missen als er een sterk signaal in de buurt is. De nieuwe pagina <a href="#/rx-fix-test">Ontvangstfix 0x8A3</a>, onder Firmware, vertelt wat het oplost, wat anderen hebben gemeten, hoe je test en waar je het meldt.</>,
        ],
      },
      {
        version: 'Demo: de instellingenpagina van de MQTT-observer',
        date: '2026-12-29',
        items: [
          <>Probeer de instellingenpagina van de <a href="#/observer-settings">MQTT-observer</a> in je browser, zonder node: de pagina van een node in je netwerk, en de eerste keer instellen van een nieuwe. Je leest er ook hoe je hem op je eigen node opent.</>,
        ],
      },
      {
        version: 'Companion met webpagina: kortere instellingen',
        date: '2026-12-29',
        items: [
          <>Nieuwe bestanden van de <a href="#/companion-web-test">testfirmware</a>, na de eerste reacties. De instellingen beginnen met wat de meeste mensen nodig hebben, en de rest staat één tik verder onder Geavanceerd. Je kiest je land voor de radio-instellingen: Nederland staat nu op SF7. Het berichtenfilter is één keuze, zoals "Bekende spamnamen". In de demo zit het allemaal.</>,
        ],
      },
      {
        version: 'Nieuwe pagina: test mee met de companion met webpagina',
        date: '2026-12-29',
        items: [
          <>Testfirmware voor 13 borden: een companion-radio die je in een browser opent, met tegelijk Bluetooth. De nieuwe pagina <a href="#/companion-web-test">Companion met webpagina</a> vertelt welke apps verbinding kunnen maken, wat je kunt verwachten, wat je kunt testen en hoe je het meldt. Met de demo probeer je de pagina in je browser, zonder radio.</>,
        ],
      },
      {
        version: 'Companion-sjabloon: twee tekstregels',
        date: '2026-12-29',
        items: [
          <>Het sjabloon <strong>Spam op de Nederlandse kanalen</strong> kijkt nu ook naar de tekst. Het verbergt berichten die op twee of meer spaties eindigen, het kenmerk van de kopieën die de spam van echte berichten maakt, en berichten van 9 bytes of meer zonder één gewone letter, cijfer of leesteken, zoals de willekeurige tekens.</>,
          <>In twee weken verkeer op zes Nederlandse kanalen zouden 14 van 2.878 gewone berichten zijn verborgen; zonder de twee tekstregels 7. Een bericht met alleen emoji (drie of meer) of geheel in een ander schrift, zoals Cyrillisch, wordt ook verborgen: laat de tweede tekstregel weg als je die wilt lezen.</>,
        ],
      },
      {
        version: 'Filtersjabloon: verzonnen hops',
        date: '2026-12-28',
        items: [
          <>Nieuw sjabloon <strong>Spam: verzonnen hops</strong>. Het vult de lijst met verzonnen hops (<code>filter forged</code>) met de 52 hashes van de Nederlandse spamgenerator, naast de persona-namen, de controle op ongeldige berichten, de loopcontrole en de limieten voor verzoeken en directe berichten.</>,
          <>Het is het eerste sjabloon dat niet voor elke repeater is: STM32-borden missen deze regel, dus de toolbox slaat hem daar over en meldt dat. Het heeft firmware v1.19.0.1-dev nodig. De hashes zijn van echte repeaters, dus draai het eerst in dry-run.</>,
        ],
      },
      {
        version: 'Filtersjablonen voor companions',
        date: '2026-12-28',
        items: [
          <>Nieuw deel <strong>Voor companions</strong> op Filtersjablonen, met drie sjablonen voor het ontvangstfilter van een DMC-companion: spam op de Nederlandse kanalen, alleen de persona-namen, en een voorzichtig begin met kapotte en late berichten. Ze verbergen berichten voor jou en veranderen niets voor anderen.</>,
          <>Bekijk de opdrachten, kopieer ze of download het bestand. De webpagina van een companion, nu in de testfase, kan deze sjablonen zelf laden. De verzonnen hops hebben companion-firmware met <code>filter forged</code> nodig; oudere firmware antwoordt daarop met een fout.</>,
        ],
      },
      {
        version: 'Filtersjablonen: nieuwe hoplimieten',
        date: '2026-12-27',
        items: [
          <>Drie spamsjablonen hebben nieuwe hoplimieten, opnieuw gemeten op Nederlands verkeer tot en met 26 december 2026. <strong>Spam: drukke stadsrepeater</strong>: directe berichten van 20 naar 24 hops, ontvangstbevestigingen van 24 naar 32. <strong>Spam: hoge locatie</strong>: antwoorden van 20 naar 24. <strong>Spam: instapgebied</strong>: antwoorden van 24 naar 20.</>,
          <>In de test houdt het stadssjabloon nu minder gewone floods tegen: 2.396 in plaats van 2.567 van de 97.825. De andere twee veranderen nauwelijks. De overige vier spamsjablonen blijven gelijk. Gebruik je een van de drie, importeer hem dan opnieuw.</>,
        ],
      },
      {
        version: 'CLI-referentie: inloggen op de updatepagina',
        date: '2026-12-27',
        items: [
          <>De beschrijvingen van <code>start ota</code> en <code>start ota ap</code> vermelden dat de updatepagina op nieuwere DMC-builds om een login vraagt: gebruiker <code>admin</code> en het adminwachtwoord van de node.</>,
          <>De knop <strong>OTA starten</strong> in USB Setup toont het antwoord van de node als die weigert, bijvoorbeeld omdat er geen adminwachtwoord is ingesteld. Eerst stond er dan toch dat de update was gestart.</>,
        ],
      },
      {
        version: 'Filter: lijsten die de node niet helemaal kon sturen',
        date: '2026-12-27',
        items: [
          <>Een antwoord van een node is hoogstens 160 bytes, dus een lange filterlijst kan afgekapt binnenkomen. Het filterpaneel zag het ontvangen deel aan voor de hele lijst, en bij het bewerken konden regels die het nooit had gezien verdwijnen of dubbel komen te staan. Nu toont het paneel het gelezen deel, meldt het dat en vergrendelt het die lijst; al het andere blijft te bewerken. Wijzig zo'n lijst met opdrachten.</>,
          <>In de tabel per payload-type zijn alleen de snelheidslimieten vergrendeld die niet gelezen zijn.</>,
          <>Bij het importeren van gedeelde instellingen, een back-up of een sjabloon wordt zo'n lijst overgeslagen en genoemd. Een export markeert hem, zodat het deel op een andere node nooit voor de hele lijst doorgaat.</>,
          <>Een import laat ook de instellingen met rust die bepalen wat een overgeslagen lijst doet, zoals filter aan/uit, dry-run, de whitelistlimiet en de uitzonderingen op afzenderregels. Anders kan de node meer tegenhouden dan je bedoelde. De melding noemt ze.</>,
          <>Een afzender- of tekstregel met een komma, zoals <code>{'x{2,4}'}</code>, wordt als één regel gelezen. Het paneel splitste zo'n regel, en bij het opslaan kon er dan een andere regel voor in de plaats komen. Je kunt zo'n regel nu ook in het paneel toevoegen en in een back-up of sjabloon bewaren. Wijzig je één regel, dan worden alleen de opdrachten voor die regel gestuurd.</>,
          <>Ook een kanaalnaam met een komma, zoals <code>#a,b</code>, wordt nu als één naam gelezen.</>,
          <>Heb je eerder een back-up gemaakt van een node met een komma in een regel of kanaalnaam? Maak die opnieuw: in de oude back-up staan de losse stukken in plaats van je eigen regel of kanaal.</>,
          <>De pagina met filtersjablonen vertelt welke lijsten niet helemaal in een sjabloon van je radio staan.</>,
        ],
      },
      {
        version: 'MQTT-berichten: verzonnen hops en zendtijdlimiet',
        date: '2026-12-26',
        items: [
          <>Het <code>filter</code>-voorbeeld op de MQTT-pagina bevat de nieuwe tellers <code>forged</code> en <code>air_gate</code>, met uitleg hoe je ze leest en hun SNMP-nummers.</>,
        ],
      },
      {
        version: 'Filter: verzonnen hops',
        date: '2026-12-26',
        items: [
          <>Het filterpaneel, de CLI-generator en filtersjablonen kunnen de lijst met verzonnen hops vullen: plak hashes, of voeg met één knop de lijst voor de Nederlandse spamgenerator toe (52 hashes). De CLI-referentie en de filtergids leggen het uit.</>,
        ],
      },
      {
        version: 'Filter: zendtijd per buur',
        date: '2026-12-26',
        items: [
          <>Het filterpaneel toont de gemeten zendtijd per buur en stelt de zendtijdlimiet in; ook de CLI-generator, de CLI-referentie, de filtergids en filtersjablonen kennen ze. Ze worden alleen gelezen van en gestuurd naar firmware die ze heeft.</>,
        ],
      },
      {
        version: 'Firmware van derden: MeshCore FUOTA',
        date: '2026-12-19',
        items: [
          <>Nieuwe pagina <strong>FUOTA-firmware</strong> onder Firmware, vanuit de flasher gelinkt als firmware van derden: flash MeshCore FUOTA van Marcel Verdult (repeaterfirmware voor nRF52840-boards die latere updates via LoRa krijgt) via USB, met een controle van de SHA-256 van de download en van de SoftDevice, of download het UF2-bestand. De pagina legt uit dat het alfa, closed source en geen DMC-firmware is, hoe je een node na het flashen instelt en hoe je terug gaat. Bugs gaan naar de maker.</>,
          <>USB Setup meldt het als een radio MeshCore FUOTA draait.</>,
        ],
      },
      {
        version: 'Filter: daglimiet, eerste hops, sleutelregels en STM32-boards',
        date: '2026-12-18',
        items: [
          <>Het filterpaneel, de CLI-generator en de filtersjablonen kennen de daglimiet van de whitelist, padmatching op de eerste hops, volledige-sleutelregels en de login-sweep- en dood-doelcontrole. Ze worden alleen gelezen van en gestuurd naar firmware die ze heeft.</>,
          <>Op een STM32-repeater zegt het filterpaneel welke regels het board weglaat in plaats van erop te falen, en een sjabloonimport noemt die opdrachten niet op dit board.</>,
          <>De <strong>Geofence-generator</strong> kan de repeaters in de cirkel alleen met de eerste hops van het pad vergelijken, en gebruikt alle 16 pad-prefixen van de huidige firmware.</>,
          <>Het MQTT-voorbeeld van het <code>filter</code>-topic toont de sleutels van observer-PR #148 (samengevoegd op 19 december 2026): de blokken voor loop, whitelist met daglimiet, unscoped, multipart, advertentietijd, eerste hops, sleutelregels en limieten per gesprek met login-sweep en dode doelen. Oudere observers laten ze weg.</>,
        ],
      },
      {
        version: 'Geofence-generator',
        date: '2026-12-18',
        items: [
          <>Nieuwe <strong>Geofence-generator</strong>: teken een cirkel op de kaart, zie de bekende repeaters erin en blokkeer verkeer via hen met <code>filter path add</code>, met de kortste prefix die uniek is onder de bekende repeaters (minstens 4 hex-tekens). Hij waarschuwt als een prefix ook repeaters buiten de cirkel raakt en als de cirkel meer bevat dan de 8 prefixen die de firmware bijhoudt. Download het resultaat als filtersjabloon of importeer het naar een radio, eerst in dry-run. De repeaterlijst komt van de openbare MeshCore-kaart (Benelux, dagelijks ververst), of upload je eigen CSV of JSON.</>,
        ],
      },
      {
        version: 'Filtersjablonen',
        date: '2026-12-18',
        items: [
          <>Nieuwe pagina <strong>Filtersjablonen</strong>: kant-en-klare filterinstellingen met een voorbeeld van hun opdrachten, een download en importeren naar een radio via USB (eventueel eerst in dry-run, niet-ondersteunde opdrachten overgeslagen en privékanaalsleutels getoond voordat ze worden verstuurd). Exporteer het filter van een radio als sjabloon, of laad je eigen. Een bijdragersgids legt uit hoe je er een aan de repository toevoegt.</>,
          <>Het filterpaneel kent de hop-limieten zonder scope, de multipart- en advertentietijd-controle en de limieten per gesprek die voor de firmware in review zijn. Het toont ze alleen voor firmware die ze noemt.</>,
        ],
      },
      {
        version: 'Loopcontrole en kanaal-whitelist in het filter',
        date: '2026-12-18',
        items: [
          <>Het <strong>Pakketfilter</strong>-paneel in USB Setup heeft een schakelaar voor de loopcontrole en een kanaal-whitelist (aan/uit, tot 16 kanalen, per kanaal alleen-hash, een privékanaal met zijn hash-byte). Beide worden van de node gelezen en ernaar geschreven, en gaan mee in een gedeeld filterbestand. De CLI-wiki, de opdrachthulp, de Filter CLI-pagina en de filtergids beschrijven <code>filter loop</code>, <code>filter whitelist</code> en de groepsdata die <code>filter channel</code> nu ook weggooit.</>,
        ],
      },
      {
        version: 'Hulp bij regiogating en filter bijgewerkt',
        date: '2026-12-12',
        items: [
          <>Het <strong>Regiogating</strong>-paneel, de CLI Wiki en de commandohulp tonen de nieuwe standaarden van <code>dc.gate</code> (5 en 2) en zeggen wanneer je de hysterese zelf moet zetten. Het filterpaneel, de pagina Filter CLI en de filtergids leggen <code>\s</code> uit.</>,
        ],
      },
      {
        version: "Firmwarepagina's: vermelding van agessaman",
        date: '2026-12-05',
        items: [
          <>De firmwarebeschrijvingen van MQTT / Observer en Companion Observer en de MQTT CLI-pagina vermelden weer dat de DMC-observer een fork is van de observer-firmware van agessaman, met een link ernaar. De slotnotitie op de MQTT CLI-pagina zegt nu dat met PSRAM alle 6 slots actief kunnen zijn.</>,
        ],
      },
      {
        version: 'Toegankelijkheid: instellingenknop in de kop',
        date: '2026-12-04',
        items: [
          <>De weergave-instellingen (tekstgrootte, lettertype, tekstafstand, beweging, contrast, onderstreepte links) open je nu met een <strong>toegankelijkheidsknop</strong> in de kop, tussen thema en taal, op elke pagina. De pagina Toegankelijkheid vertelt nog steeds wat de toolbox doet voor toetsenbord- en schermlezergebruikers, en opent dezelfde instellingen.</>,
        ],
      },
      {
        version: 'USB Setup: DMC-functies van 4 december',
        date: '2026-12-04',
        items: [
          <>Nieuw <strong>Mesh-klok</strong>-paneel voor <code>clock mesh</code>: aan/uit, quorum (3-16), venster (10-3600 s) en verlooptijd van een meting (10-1440 min), plus live status (wacht of gelijkgezet, bronnen, laatste sync en zijn stap, reden van stand-by, klok van de node).</>,
          <>Nieuw <strong>Stroom</strong>-paneel voor <code>radio.rxps</code> (stroombesparing bij ontvangen, uit of 1-3, met uitlezing van het luisteraandeel) en <code>cpu.freq</code> (standaard, 80, 160 of 240 MHz). Elke instelling verschijnt alleen als de node niet <code>unsupported</code> antwoordt.</>,
          <>Nieuw paneel <strong>Tweede preset (radio2)</strong>: de preset (frequentie, bandbreedte, SF, CR), periode, venster, wachten, TTL, zenden, wat mag oversteken en de richting, plus uitlezing van <code>radio2 status</code> en <code>radio2 stats</code>. Het inlezen kan tegen antwoorden die op 160 bytes zijn afgekapt.</>,
          <>Nieuw <strong>Fleet-jobs</strong>-paneel om een repeater aan te melden: kanaal, de twee sleutelplaatsen, tags, hoogste niveau, ack-spreiding, aan/uit, status en tellers. Dit gaat direct naar de node en zit niet in een back-up, omdat de node het kanaalgeheim en de sleutels nooit meer laat zien.</>,
          <>Pakketfilter: <strong>privé-volgkanalen</strong> met sleutel (afgeschermde invoer; de sleutel wordt nooit meer getoond en komt nooit in een back-up of gedeeld bestand), <strong>uitzonderingen</strong> (<code>filter allow</code>), een <strong>minimale SNR</strong> (<code>filter snr</code>, in stappen van een kwart dB), de vulling van de advert-cache zoals de node die meldt (<code>cache N/M</code>), en een korte uitleg van de patroonsyntax voor afzender- en tekstregels.</>,
          <>Elk paneel verschijnt alleen op firmware die zijn commando beantwoordt. Back-ups nemen de instellingen van mesh-klok, stroom en tweede preset mee. <Doc href={DOCS.cli}>CLI-commando's</Doc> · <Doc href={DOCS.packetFilter}>Referentie pakketfilter</Doc>.</>,
        ],
      },
      {
        version: 'Toolbox: pagina fleet-jobs',
        date: '2026-12-04',
        items: [
          <>Nieuwe pagina <strong>Fleet-jobs</strong> (Handleidingen): maak of laad een beheersleutel, onderteken een job, verstuur hem via een USB-companion en controleer acks, allemaal in de browser. Jobs zijn byte voor byte gelijk aan die van <code>dmc_fleet.py</code> uit de firmware; jobnummers lopen per sleutel 1, 2, 3 en de browser onthoudt het laatste. De privésleutel wordt nooit geüpload of opgeslagen.</>,
        ],
      },
      {
        version: 'USB Setup: batterijpoort',
        date: '2026-12-04',
        items: [
          <>Nieuw <strong>Batterijpoort</strong>-paneel voor de repeater-<code>bat.gate</code>: aan- of uitzetten en de afschakel- en hervatspanning (mV) instellen, plus live status uitlezen (stuurt door of gestopt, batterijspanning of "geen batterijmeting", tijd in die toestand, hoe vaak hij stopte en hoeveel pakketten hij tegenhield). Alleen getoond op DMC-repeaterfirmware die <code>get bat.gate</code> met on/off beantwoordt.</>,
          <>Het paneel controleert dat hervatten boven afschakelen ligt en binnen het bereik (2000-30000 mV) valt, en stuurt de twee waarden in de volgorde die de firmware accepteert: eerst hervatten als beide omhoog gaan, eerst afschakelen als beide omlaag gaan. Back-ups nemen de instelling mee.</>,
        ],
      },
      {
        version: 'Toolbox: 13 extra talen',
        date: '2026-12-03',
        items: [
          <>De toolbox is ook beschikbaar in het Frans, Spaans, Italiaans, Pools, Portugees, Tsjechisch, Zweeds, Deens, Noors, Fins, Hongaars, Roemeens en Grieks, dezelfde talen als meshcore-info.eu. Ze zijn machinaal vertaald en staan in het taalmenu onder <strong>Machinaal vertaald</strong>. Elke pagina toont een korte melding met een link om een fout te melden.</>,
          <>Wat nog niet vertaald is, staat in het Engels, net als deze changelog.</>,
        ],
      },
      {
        version: 'Toegankelijkheid: weergave-instellingen',
        date: '2026-12-03',
        items: [
          <>Nieuwe pagina <strong>Toegankelijkheid</strong> (voettekst, "Deze site"): tekstgrootte tot 150%, een keuze van lettertype (IBM Plex Sans, OpenDyslexic of Atkinson Hyperlegible Next), ruimere tekstafstand, minder beweging, meer contrast en altijd onderstreepte links. Keuzes werken meteen en blijven bewaard in deze browser.</>,
          <>Voor iedereen: tekst volgt de lettergrootte die in de browser is ingesteld, minder beweging en meer contrast volgen het besturingssysteem, en de kop schakelt bij grotere tekst eerder over op de menuknop.</>,
        ],
      },
      {
        version: 'Kanalenbrowser: compacte kaarten, lokaal eerst',
        date: '2026-12-03',
        items: [
          <>Kaarten tonen hoogstens zes scopes, Nederlandse eerst, met een <strong>+N</strong>-chip die de details opent, en een bereikregel met het aantal landen en scopes. De sleutel staat nu in de details. Een wereldwijd kanaal met meer dan duizend scopes maakt zijn kaart niet meer duizenden pixels hoog.</>,
          <>Lijstregels blijven op één regel met een klikbaar aantal scopes; sorteren op scopes sorteert op dat aantal. De details groeperen de scopes per land, NL eerst, met een filtervak.</>,
          <>De standaardvolgorde is <strong>lokaal eerst</strong>: alleen-Nederlandse kanalen, dan grotendeels Nederlands, wereldwijd met NL en de rest. Een sorteermenu biedt ook recent actief, meeste berichten, grootste bereik en naam.</>,
          <>De bronregel staat nu in de ondertitel van de pagina; de kerncijfers zijn altijd zichtbaar en de top-10-lijsten klappen in onder Hoogtepunten.</>,
        ],
      },
      {
        version: 'CLI Wiki & flasher: MeshCore 1.19.0',
        date: '2026-12-03',
        items: [
          <><strong>CLI Wiki</strong>, officiële MeshCore-weergave: de opdrachten die nieuw zijn in v1.19.0, met een <strong>v1.19.0</strong>-badge: <code>advert.loc</code> en de <code>gps fix</code>-opdrachten op elke serverrol, de GPS-opdrachten van de companion, <code>adc.multiplier</code>, <code>ble.name</code>, <code>buzzer</code> en de <code>ui.*</code>-scherminstellingen, <code>get</code> / <code>set ro.password</code> voor repeaters en sensoren, en de <code>gps guard</code>-opdrachten van builds die ze hebben. De DMC- en Meshcomod-weergaven zijn ongewijzigd.</>,
          <><strong>Flasher</strong>: de officiële v1.19.0 wordt aangeboden. De aanbevolen versie blijft 1.18.0 tot DMC een stabiele 1.19.0.x uitbrengt.</>,
        ],
      },
      {
        version: 'Flasher: stabiel of dev',
        date: '2026-12-02',
        items: [
          <>De rollende <strong>dev-builds</strong> staan weer in de lijst. Elke versie in de keuzelijsten zegt wat hij is, bijv. <strong>1.18.0.1 (stable)</strong> en <strong>1.18.0.1-dev (dev)</strong>, en een groep opent op de stabiele release in plaats van op de dev-build van dezelfde versie.</>,
          <>De firmwarelijsten worden na elke DMC-firmwarerelease ververst, niet alleen eens per dag.</>,
        ],
      },
      {
        version: 'MQTT & startpagina: DutchMeshCore-bestemmingen',
        date: '2026-12-02',
        items: [
          <>De pagina's <strong>MQTT-bridge</strong> en <strong>MQTT-instellingen</strong> beschrijven alleen de DutchMeshCore-collectors (<code>dutchmeshcore-1</code>, <code>dutchmeshcore-2</code>) en <code>meshcore-analyzer-eu</code>. De presetkeuze toont elke firmware-preset met zijn firmwarenaam, en de inlogvelden volgen wat de firmware voor de gekozen preset nodig heeft.</>,
          <>De beschrijvingen in de CLI Wiki noemen geen andere brokers meer; de opdrachten zijn ongewijzigd.</>,
          <>Startpagina: de lijst MeshCore Analyzers toont alleen analyzers die DutchMeshCore-gegevens krijgen (Cornmeister.nl, MC-Radar, MC Spam Detector en MeshCore Analyzer EU). MeshRank staat nu op de pagina met gekoppelde projecten.</>,
        ],
      },
      {
        version: 'Toolbox: DutchMeshCore-kleuren',
        date: '2026-12-02',
        items: [
          <>De toolbox heeft nu de DutchMeshCore-kleuren in donkere en lichte weergave: merkblauw voor links, knoppen en focus, merkrood alleen in het logo. meshcore-info.eu houdt zijn eigen look.</>,
          <>Waarschuwingen zijn oranjegeel; rood is voor wat verloren of kapot kan gaan (een apparaat wissen, zijn identiteit vervangen, een privésleutel) en voor fouten. Tekst en badges halen WCAG AA-contrast in beide weergaven.</>,
        ],
      },
      {
        version: 'Toolbox: nieuwe look en makkelijker vinden',
        date: '2026-12-01',
        items: [
          <>Nieuwe look, gedeeld met meshcore-info.eu: één kop met menu's, donkere en lichte weergave en een voettekst.</>,
          <>Elke pagina begint hetzelfde: het onderdeel, de titel en één regel over wat de pagina doet. Titels komen overeen met het menu.</>,
          <>De startpagina toont elke tool als kaart, per taak. Druk op / of Ctrl+K om pagina's, onderdelen en CLI-commando's te zoeken.</>,
          <>Lange pagina's hebben bij elk onderdeel een "#"-link en een lijst "Op deze pagina". Een link als <code>#/filter-guide#dry-run</code> opent bij dat onderdeel.</>,
          <>De CLI-wiki, het changelog-tabblad en de filters van de kanalenbrowser staan in het adres, zodat je een weergave kunt delen.</>,
          <>Elk commandoblok heeft een Kopieer-knop.</>,
          <>Pagina's zeggen wanneer hun gegevens voor het laatst zijn gecontroleerd. De flasher toont de datum van de firmwarelijsten en de kanalenbrowser meldt het als hij voorbeeldgegevens toont.</>,
        ],
      },
      {
        version: 'Filter: kanalen op alleen hash & herkenning op sleutel',
        date: '2026-12-01',
        items: [
          <><strong>Fix:</strong> een kanaal dat met <code>filter channel add hash</code> was geblokkeerd, werd gelezen als een kanaal met een naam als <code>#bot (23 hash)</code>, waardoor bij toepassen, delen of terugzetten de modus verloren ging. Ook het laatste kanaal van een lange, afgekapte lijst werd verkeerd gelezen. Bestanden met de verkeerde naam worden bij het laden hersteld.</>,
          <><strong>Filter-CLI, filtergids en USB Setup</strong>: elk geblokkeerd kanaal heeft een schakelaar <strong>Alleen hash</strong>, ook in de generator. Op oudere firmware zou de opdracht een kanaal met de naam <code>hash</code> blokkeren, dus met een verbonden node verschijnt de schakelaar alleen als de node het ondersteunt, en de generator waarschuwt ervoor.</>,
          <>Kanaalnamen van meer dan 31 bytes worden geweigerd, net als in de firmware. Bij het terugzetten van een back-up worden de filterinstellingen nu gecontroleerd.</>,
          <><strong>CLI Wiki en filtergids</strong>: bijgewerkt voor de dev-builds van 1 december (herkenning op sleutel, <code>filter channel add hash</code>, volgorde van de snelheidslimiet, malformed-scan). <code>filter age</code> is nu in beide richtingen beschreven.</>,
          <><strong>USB Setup</strong>: de hulptekst van het filterpaneel beschreef opties die niet bestaan; herschreven.</>,
        ],
      },
      {
        version: 'Flasher & CLI Wiki: Companion Observer',
        date: '2026-11-23',
        items: [
          <><strong>Flasher</strong>: nieuwe groep <strong>DutchMeshCore Companion Observer Firmware</strong> voor de <code>dmc-companion-observer-*</code>-releases, met App-update en volledige flash per bord. De companion-filtergroep pakt deze releases niet meer op.</>,
          <><strong>CLI Wiki</strong>: nieuwe variant <strong>DutchMeshCore – Companion Observer</strong>: de companion-CLI, de MQTT- en wifi-instellingen van de observer en het ontvangstfilter, zonder de OTA-, SNMP-, meldings- en buuropdrachten die hij niet heeft.</>,
          <><strong>CLI Wiki</strong>: de nieuwe observer-opdrachten toegevoegd: <code>mqtt.selfheal</code>, <code>mqtt.breaker.interval</code>, <code>get mqtt.stacks</code>, <code>get crash</code> / <code>clear crash</code>, <code>mqtt.neighbors auto</code> en <code>mqttN.neighbors</code> per slot, plus <code>wifi.txpower</code> en <code>mqttN.iata</code> per slot.</>,
          <><strong>USB Setup</strong>: een vinkje <strong>WiFi IPv6</strong> bij de wifi-instellingen, alleen zichtbaar als de observer op <code>get wifi.ipv6</code> antwoordt; back-ups nemen de instelling mee. De CLI Wiki noemt <code>wifi.ipv6</code>.</>,
          <><strong>USB Setup</strong>: de lijst met broker-presets bevat nu alle <strong>42</strong> presets van de firmware (nieuw: <code>sacmesh</code>, <code>upstatemesh</code>, <code>comchan</code> en <code>virginiamesh</code>).</>,
        ],
      },
      {
        version: 'Flasher: herstart na het flashen',
        date: '2026-10-22',
        items: [
          <><strong>Flasher</strong>: ESP32-borden starten na het flashen nu de nieuwe firmware op in plaats van in de bootloader te blijven tot je op reset drukt. Een mislukte flash toont nu het foutscherm (eerst stond er klaar) en geeft de seriële poort vrij, zodat Opnieuw proberen werkt.</>,
        ],
      },
      {
        version: 'USB Setup & CLI Wiki: dc.gate echte TX-duty',
        date: '2026-10-19',
        items: [
          <><strong>Regiogating</strong>-paneel, CLI Wiki en de commandohulp beschrijven de <code>dc.gate</code>-drempel nu als de echte TX-duty-cycle (standaard 35) in plaats van een deel van het duty-cycle-budget (standaard 70). De live status toont <code>duty</code>, en het paneel valt terug op standaard 35.</>,
        ],
      },
      {
        version: 'CLI Wiki & filter: v1.18-companion en Meshcomod',
        date: '2026-10-16',
        items: [
          <><strong>CLI Wiki</strong>: sinds v1.18 heeft de companion een kleine eigen CLI (opdrachtregel van de app, USB-serieel, remote CLI). Het companion-overzicht toont nu alleen wat hij beantwoordt, en voegt <code>set pin</code>, <code>get</code> / <code>set tz.offset</code> en de WiFi-opdrachten van WiFi-builds toe (<code>wifi.enabled</code>, <code>wifi.clear</code>, <code>get wifi.ip</code>). Ook nieuw: <code>get</code> / <code>set cad</code>.</>,
          <>FEM-versterking (<code>radio.fem.rxgain</code> / <code>txgain</code>) en ventilatorbediening zijn in v1.18 upstream board-opdrachten, dus ze staan nu bij elke rol, met de boards erbij. Opdrachten die alleen in DMC-dev-builds zitten, hebben een <strong>v1.18-dev</strong>-badge. Toelichting toegevoegd bij <code>set repeat on</code> op room-servers, <code>set af</code> (0-9), <code>agc.reset.interval</code> (seconden) en de standaard van <code>loop.detect</code>; <code>region load</code> staat nu beschreven als de import over meerdere regels die het is.</>,
          <>Nieuwe CLI Wiki-variant <strong>Meshcomod (EV Fork) – Companion</strong>: de companion-CLI, het ontvangstfilter, SNMP, WiFi-instellingen die direct werken en <code>ota check</code> / <code>ota update</code> / <code>ota url</code> voor het commandocontact.</>,
          <>CLI Wiki-varianten linken nu naar hun eigen documentatie: het Meshcomod-ontvangstfilter, de <strong>SNMP-OID-tabel</strong> (de boom van de DMC-observer plus companion-waarden onder <code>.9</code> en tellers van het ontvangstfilter onder <code>.10</code>), OTA en de changelog van de fork, en de CLI- en SNMP-referentie van de DMC-observer.</>,
          <><strong>Filter CLI-generator</strong>: nieuw doel <strong>Meshcomod-companion</strong> dat alleen de opdrachten van het ontvangstfilter van de companion maakt. USB Setup en de filtergids herkennen de statusregel (<code>Filter on: Hidden [...]</code>) en tonen alleen die instellingen; de gids heeft een nieuw companion-deel over verborgen en verwijderde berichten.</>,
          <><strong>USB Setup</strong>: op room-servers met v1.18 of nieuwer kan het vakje voor herhalen alleen nog uit, omdat de firmware <code>set repeat on</code> weigert.</>,
          <><strong>USB Setup</strong> verbindt nu ook met een v1.18-<strong>companion</strong> via zijn seriële console (de officiële firmware in CLI Rescue, Meshcomod op ESP32 altijd): naam, radio en de geavanceerde radio-instellingen die hij beantwoordt, plus het ontvangstfilter op Meshcomod. Onderdelen die een companion niet heeft, worden verborgen.</>,
          <><strong>Flasher</strong>: de nRF52-builds van Meshcomod (Seeed Wio Tracker L1, BLE- en USB-companion) staan er nu ook in. Eerder werden alleen de ESP32-builds opgepikt.</>,
        ],
      },
      {
        version: 'Filter, CLI & flasher: actuele DMC-dev-firmware',
        date: '2026-10-15',
        items: [
          <>USB-instellingen en de <strong>Filter CLI-generator</strong> ondersteunen nu de nieuwe pakketfilter-instellingen: dry-run, de zachte grens per type, het advertentievenster, de maximale berichtleeftijd, geblokkeerde pad-prefixen, afzender-/tekstregels en de volglijst. Elke instelling wordt van het apparaat gelezen en alleen getoond als de aangesloten firmware hem kent, dus v1.17.1-builds blijven werken. Oudere deelbestanden zijn nog steeds te importeren.</>,
          <><strong>Fix:</strong> op firmware met de zachte grens las USB-instellingen elke snelheidslimiet terug als standaardwaarde (het antwoord kreeg een derde kolom), en opslaan wiste een ingestelde zachte grens.</>,
          <><strong>Regiogating</strong>-paneel: de helptekst beschreef <code>dc.gate</code> ten onrechte als gebaseerd op het aantal buren; hij legt nu het duty-cycle-budgetmodel uit in NL / EN / DE. Het paneel verschijnt nu op elke DMC-firmware die <code>get dc.gate</code> met on/off beantwoordt, en niet meer op firmware die <code>??: dc.gate</code> antwoordt.</>,
          <><strong>CLI-wiki</strong>: de nieuwe filtercommando's toegevoegd, plus <code>set dutycycle auto</code>, <code>stop ota</code>, <code>start ota ap</code>, <code>ota branch</code> prod/beta, <code>get link.status</code> / <code>link.diag</code> / <code>link.dns</code>, <code>mqtt.advert.verify</code>, ventilatorbediening, <code>power</code> en <code>gps diag</code>, en de <code>dc.gate</code>-beschrijvingen gecorrigeerd.</>,
          <>MQTT-broker-presets bijgewerkt naar alle <strong>38</strong> (voegt <code>ntxmesh</code>, <code>bsmesh</code>, <code>marwoj</code> toe).</>,
          <><strong>Flasher</strong>: de doorlopende <code>dmc-repeater-dev</code>- en <code>dmc-repeater-packetlog-dev</code>-builds staan nu met de versie uit de bestandsnaam in de lijst (nu <strong>1.18.0-dev</strong>) in plaats van alleen "dev".</>,
        ],
      },
      {
        version: 'USB-instellingen: regio & regiogating',
        date: '2026-08-24',
        items: [
          <>Nieuw <strong>Regio</strong>-paneel in USB-instellingen: bewerk de regioboom van de repeater (regio's toevoegen / hernoemen / verwijderen, flood toestaan / weigeren, en de <strong>thuis</strong>- en <strong>standaard</strong>-scope kiezen), ontdek zero-hop <strong>buren</strong> (<code>discover.neighbors</code> / <code>discover.scopes</code>), en deel of importeer de config als JSON, afgestemd op config.meshcore.io. Regio is een basis-repeaterfunctie (v1.10+), getoond voor elk regio-capabel apparaat.</>,
          <>Apart <strong>Regiogating</strong>-paneel voor <strong>duty-cycle-regiogating</strong> (<code>dc.gate</code> aan/uit, drempel en hysterese, plus live status uitlezen), alleen getoond op DMC MQTT observer-firmware die <code>get dc.gate</code> ondersteunt.</>,
          <>Opslaan past de boom toe op het apparaat met losse commando's <code>region put</code> / <code>remove</code> / <code>allowf</code> / <code>denyf</code>, en <strong>Import / Export</strong> verwerkt de volledige regioconfiguratie.</>,
          <>De nieuwe regio- en <code>dc.gate</code>-CLI-commando's gedocumenteerd (en <code>af</code> gecorrigeerd naar "airtime factor") in de CLI-referentie, in NL / EN / DE.</>,
        ],
      },
      {
        version: 'UI-vernieuwing: navbar, Duits & lettertypen',
        date: '2026-08-19',
        items: [
          <>De <strong>navbar</strong> herbouwd tot vijf gegroepeerde menu's (Tools / Configureren / Info) met losse kiezers voor <strong>thema</strong> en <strong>taal</strong>, zodat hij niet meer omslaat bij langere labels; het actieve menu wordt nu gemarkeerd.</>,
          <>Een volledige <strong>Duitse (Deutsch)</strong> vertaling toegevoegd, te kiezen via de nieuwe drietalige kiezer (NL / EN / DE).</>,
          <>Nieuwe typografie: <strong>Aldrich</strong>-koppen, <strong>IBM Plex Sans</strong>-tekst en <strong>IBM Plex Mono</strong>-code.</>,
          <><strong>Aan de slag</strong> behandelt nu de <strong>DMC Room Server MQTT</strong>-build en de wifi-OTA (<code>ota check</code> / <code>ota update</code>), die de CLI-wiki toont voor zowel repeater- als room-server-builds.</>,
          <>Nieuwe snelkoppelingen: <strong>Node-instellingen</strong> (settings.dutchmeshcore.nl) op de startpagina en <strong>Triangulator</strong> in het Tools-menu. MCtoMQTT vermeldt nu dat de PacketLog-firmware nodig is.</>,
          <>Correcties: het PacketLog-boardaantal gecorrigeerd, de OTA-/fabrieksreset-commando's in USB-instellingen hersteld (<code>start ota</code> / <code>erase</code>), MQTT-slots 3-6 gedocumenteerd in de CLI-wiki en verouderde firmware-links vernieuwd.</>,
        ],
      },
      {
        version: 'Flasher: PacketLog-firmwaregroep',
        date: '2026-08-19',
        items: [
          <>De <strong>DutchMeshCore-PacketLog-Firmware</strong>-groep toegevoegd – de DMC-repeater-builds met seriële packetlogging (88 boards, v1.17.1) – naast de bestaande repeater- en MQTT-groepen.</>,
          <>Alle firmware-groepen <strong>starten nu ingeklapt</strong> voor een overzichtelijkere lijst; klap de gewenste groep uit.</>,
        ],
      },
      {
        version: 'USB-instellingen: volledige firmware-pariteit',
        date: '2026-08-12',
        items: [
          <>Het <strong>packetfilter per broker</strong> toegevoegd per slot (Alles / Geen plus een selectievakje per packettype), gelijk aan de firmware. <Doc href={DOCS.brokerFilter}>Referentie filter</Doc>.</>,
          <>Broker-preset-dropdown bijgewerkt naar alle <strong>35</strong> presets (voegt <code>meshcore-analyzer-eu</code> en andere toe).</>,
          <>Bediening voor <strong>buur-publicatie</strong> (aan plus interval) en de <strong>radio-watchdog</strong>-instelling, alleen getoond op firmware die ze ondersteunt. <Doc href={DOCS.neighbours}>Referentie buurontdekking</Doc>.</>,
          <>Seriële <strong>bridge</strong> (RS232 / ESP-NOW), externe <strong>FEM-versterking</strong> (RX/TX) en LR2021 side-detector-SF's, afhankelijk van wat het aangesloten apparaat meldt.</>,
          <><strong>Import / Export</strong> verwerkt nu al het bovenstaande, zodat een back-up de volledige observer-configuratie herstelt.</>,
        ],
      },
      {
        version: 'Flasher: veiliger flashen',
        date: '2026-08-12',
        items: [
          <>Een <strong>back-upherinnering</strong> vóór het flashen die aanraadt eerst de apparaatconfiguratie te exporteren (met een snelkoppeling naar USB-instellingen), omdat flashen MQTT-/observer-instellingen, filters per slot, wifi en meldingen kan wissen.</>,
          <>Een <strong>waarschuwing bij een eerste observer-installatie</strong>: observer-firmware als alleen-app-image installeren wordt gemarkeerd, met verwijzing naar de merged "Full flash"-image zodat de partitietabel wordt geschreven. Werkt ook voor geüploade observer-<code>.bin</code>-bestanden.</>,
          <>De tekst is firmware-neutraal, dus ook agessaman-observer-firmwaregebruikers zijn gedekt.</>,
        ],
      },
    ],
  },
  de: {
    firmware: [
      {
        version: 'v1.19.0.1 · dev',
        date: '2027-01-02',
        title: 'Companion: wiederholte Nachrichten ausblenden',
        items: [
          <><strong><code>filter echo &lt;Minuten&gt;</code></strong> blendet eine Kanalnachricht aus, wenn derselbe Absender und Text in den letzten so vielen Minuten auf diesem Kanal schon angezeigt wurden. Gedacht ist es gegen Aufnahmen alter Nachrichten, die jemand erneut sendet. Standardmäßig aus, in den Dev-Builds jedes DMC-Companion ab Januar 2027: dem DMC Companion, dem mit Webseite (ein Feld auf der Seite selbst) und dem DMC Companion Observer. Meshcomod (EV Fork) hat es ab pre13. <Doc href={DOCS.echo}>Echos</Doc></>,
          <><strong>Es hilft nur dir, nicht dem Mesh</strong>: Die Nachrichten werden weiterhin gesendet und weitergeleitet und kosten genauso viel Sendezeit.</>,
          <><strong>Du kannst echte Nachrichten verpassen</strong>: Es blendet auch aus, was Menschen absichtlich erneut senden, bei 60 Minuten etwa 41% davon.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-31',
        title: 'MQTT Observer: Frequenzabweichung jedes Pakets',
        items: [
          <><strong>Frequenzabweichung</strong> in den Paketnachrichten (<code>freq_error</code>): wie weit neben der Frequenz deines Nodes jedes Paket gesendet wurde, in Hz. Funkgeräte mit einem SX1262, SX1268, LLCC68 oder SX1276 messen das.</>,
          <>Standardmäßig bekommen es nur die DutchMeshCore-Broker und der EU-Analyzer. Für jeden anderen Broker wählst du es selbst: <code>set mqttN.freqerror on</code> oder <strong>Frequency error</strong> bei diesem Broker auf der Einstellungsseite. <code>off</code> schaltet es aus, auch für unsere eigenen Broker. <Doc href={DOCS.mqttImpl}>MQTT-Nachrichten</Doc></>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-27',
        title: 'MQTT Observer: neue Einstellungsseite mit einem Tab für Nachbarn',
        items: [
          <><strong>Tab für Nachbarn (Neighbours)</strong> auf der Einstellungsseite (WebConfig) des MQTT-Observers: die Repeater, die dein Node direkt gehört hat, in einer Liste und auf einer Karte, mit Name, Entfernung, Richtung, Signal und wann sie zuletzt gehört wurden. Die Karte funktioniert auch ohne Internet. Für Entfernungen und die Karte braucht dein Node eine Position, und ein Nachbar steht auf der Karte, wenn sein Advert eine Position enthält. Nach einem Neustart ist die Liste zuerst leer.</>,
          <>Die Einstellungsseite hat das DMC-Aussehen, hell und dunkel. Felder, die du geändert, aber noch nicht gespeichert hast, bekommen einen bernsteinfarbenen Balken.</>,
          <><strong>Öffne die Seite über die IP-Adresse des Nodes</strong> oder über einen lokalen Namen, der auf <code>.local</code>, <code>.lan</code> oder <code>.home</code> endet. Der Node nimmt Änderungen nur von seiner eigenen Seite an. Hinter einem Reverse Proxy muss der Proxy die IP-Adresse des Nodes als <code>Host</code> senden und den Header <code>Origin</code> entfernen.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-27',
        title: 'Anmeldung auf der Update-Seite',
        items: [
          <>Auf ESP32-Boards verlangt die Seite von <code>start ota</code> eine Anmeldung: Benutzer <code>admin</code> und das Admin-Passwort des Nodes. Das gilt auch für Uploads mit einem Skript. Ohne Admin-Passwort bleibt die Seite geschlossen; setze eines mit <code>password &lt;neues Passwort&gt;</code>.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-27',
        title: 'Immer eine Antwort auf Eigentümerinformationen',
        items: [
          <>Eine App bekommt Firmware-Version, Name und Eigentümerinformationen eines Repeaters in einer Antwort von höchstens 163 Bytes. Mit einem langen Namen und einem langen Eigentümertext passte das nicht: Es kam keine Antwort, und der Repeater konnte dadurch instabil werden. Jetzt fehlt in der Antwort das Ende des Eigentümertexts. <code>get owner.info</code> zeigt weiterhin den ganzen Text.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-26',
        title: 'Erfundene Hops',
        items: [
          <><strong>Erfundene Hops</strong> (<code>filter forged add &lt;hash,hash,...&gt;</code>, <code>remove</code>, <code>list [from]</code>, <code>clear</code>, <code>run &lt;2-8&gt;</code>): Ein Kanal-Flood, dessen erste 3 Hops alle auf deiner Liste stehen, wird nicht weitergeleitet. Gedacht für den Spam-Generator, der Hops vor seinen Pfad setzt, die er nie genommen hat. Die Liste ist leer, bis du sie füllst, und fasst bis zu 128 Hashes aus 2 oder 3 Bytes. Drops in <code>filter stats forged</code>. Nicht auf STM32-Boards.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-26',
        title: 'Sendezeit pro Nachbar',
        items: [
          <><strong>Sendezeit pro Nachbar</strong> (<code>filter air</code>, <code>filter air clear</code>): wie viel der letzten Stunde jeder Nachbar gesendet hat, der aktivste zuerst. Das läuft immer. Nachbarn werden an den ersten 2 Bytes des Hashes unterschieden, Floods mit 1-Byte-Hops zählen daher nicht mit.</>,
          <><strong>Optionale Sendezeit-Sperre</strong> (<code>filter air gate on|off</code>, <code>filter air limit &lt;1-100|auto&gt;</code>), standardmäßig aus: Von einem Nachbarn, der das Limit erreicht, werden Kanalnachrichten, Kanaldaten und Adverts nicht mehr weitergeleitet, bis er wieder darunter liegt. <code>auto</code> ist das gesetzliche Limit, 10 % auf 869,4-869,65 MHz. Direktnachrichten, Logins und Kanäle auf einer aktiven Whitelist kommen weiter durch. Drops in <code>filter stats air gate</code>. Nicht auf STM32-Boards.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-18',
        title: 'Paketfilter Repeater',
        items: [
          <>Die Toolbox fragt diese Einstellungen nur ab, und sendet sie nur, wenn die Firmware sie unter <code>filter stats</code> oder in den Gruppen von <code>filter help</code> nennt.</>,
          <><strong>Hop-Limits ohne Scope</strong> (<code>filter hops unscoped &lt;Typ&gt; &lt;0-64|off&gt;</code>): ein zweites Hop-Limit pro Typ, nur für Floods ohne Scope. Drops in <code>filter stats unscoped</code>.</>,
          <><strong>Multipart-Prüfung</strong> (<code>filter multipart on|off</code>) und <strong>Advert-Zeitprüfung</strong> (<code>filter advert time on|off|&lt;Minuten&gt;</code>): MULTIPART muss die Hop-Limits des getragenen Typs einhalten; wiederholte und vordatierte Adverts werden verworfen. Die zweite Zeile von <code>filter stats advert</code> zeigt diese Drops.</>,
          <><strong>Limits pro Fluss</strong> (<code>filter flow on|off|clear</code>, <code>filter flow &lt;req|conv|group|anon&gt; &lt;burst&gt; &lt;secs&gt;</code>, <code>filter flow direct on|off</code>, <code>filter flow acl &lt;1-16&gt;</code>): ein Token-Bucket pro Gespräch, vor den Ratenlimits pro Typ. Drops in <code>filter stats flow</code>.</>,
          <><strong>Tageslimit für nicht gelistete Kanäle</strong> (<code>filter whitelist limit &lt;1-9999&gt;|off</code>, <code>filter whitelist limit hour &lt;0-23&gt;</code>, <code>list</code>, <code>reset</code>): mit eingeschalteter Whitelist darf ein nicht gelisteter Kanal trotzdem so viele Gruppenpakete pro Tag senden; ein Kanal darüber bleibt bis zum Tag nach der nächsten Prüfung gesperrt. Gezählt pro Hash-Byte. Eine zweite Zeile von <code>filter stats whitelist</code> zeigt es.</>,
          <><strong>Nur die ersten Hops</strong> (<code>filter path first &lt;1-3&gt;|off</code>): die blockierten Pfad-Präfixe mit den ersten Hops des Pfads vergleichen, über die ein Paket ins Mesh kam, statt mit jedem Hop. Die Pfadliste des Repeaters fasst jetzt 16 statt 8 Präfixe.</>,
          <><strong>Vollschlüssel-Regeln</strong> (<code>filter key add &lt;hex 8-16&gt; [secs]</code>, <code>remove</code>, <code>list [from]</code>, <code>clear</code>): Adverts und Logins eines Nodes über seinen vollen öffentlichen Schlüssel blockieren oder drosseln, bis zu 16 Regeln. Vor allen anderen Regeln geprüft, auch bei direkt gerouteten Logins. Drops in <code>filter stats key</code>.</>,
          <><strong>Login-Sweep und tote Ziele</strong> (<code>filter flow sweep &lt;1-8&gt; &lt;Minuten&gt;|off</code>, <code>filter flow dead &lt;1-50&gt; &lt;Minuten&gt;|off</code>): ein Schlüssel darf sich pro Fenster nur bei so vielen Nodes anmelden, und ein gefluteter Anfragefluss ohne Antwort wird auf eine Anfrage pro Zeitraum gehalten. Drops in <code>filter stats sweep</code> und <code>filter stats dead</code>.</>,
          <><strong>STM32-Repeater</strong> (wio-e5, wio-e5-mini, RAK3x72, Tiny Relay, Nucleo WL55JC) passen mit einem schlanken Filter wieder in 256 KB Flash: er lässt die Limits pro Fluss (mit Sweep und Dead), Whitelist, Advert-Zeitprüfung, Hop-Limits ohne Scope, Multipart-Prüfung, Beobachtungsliste, Ausnahmen, erste Hops und Vollschlüssel-Regeln weg. Diese Befehle antworten <code>&lt;name&gt; not supported on this board</code> und fehlen in <code>filter help</code>; das Nachrichtenalter bleibt.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-18',
        title: 'Repeater',
        items: [
          <><strong>Paketfilter: Schleifenprüfung</strong> (<code>filter loop on|off</code>, standardmäßig aus): ein weitergeleiteter Flood, dessen Pfad mit 2- oder 3-Byte-Hashes denselben Repeater-Hash zweimal enthält, ist eine Schleife über Repeater gelaufen und wird verworfen. Anders als <code>set loop.detect</code> erkennt sie eine Schleife zwischen beliebigen Repeatern, nicht nur über diesen. Drops pro Pakettyp in <code>filter stats loop</code>. <Doc href={DOCS.packetFilter}>Paketfilter-Referenz</Doc></>,
          <><strong>Paketfilter: Kanal-Whitelist</strong> (<code>filter whitelist on|off|list|add [hash] &lt;#name|Public|Hex-Byte&gt;|remove &lt;Name&gt;</code>): eingeschaltet und nicht leer werden nur Gruppentext und Gruppendaten auf gelisteten Kanälen weitergeleitet; auch Public nur, wenn gelistet. Ein privater Kanal wird mit seinem Hash-Byte gelistet (<code>5A</code> oder <code>0x5a</code>). Bis zu 16 Kanäle; Drops in <code>filter stats whitelist</code>.</>,
          <>Die Sperrliste von <code>filter channel</code> verwirft jetzt auch Gruppendaten (GRP_DATA) auf einem blockierten Kanal, nicht nur Gruppentext.</>,
          <>Auf Boards mit LoRa-FEM startet <code>set radio.fem.rxgain on|off</code> jetzt die Schätzung des Grundrauschens neu, damit der Repeater nicht das bei der alten Verstärkung gemessene Rauschen behält. Room-Server, Sensoren und Companions auf FEM-Boards tun dasselbe.</>,
          <>Noch nicht auf Hardware getestet.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-12',
        title: 'Repeater, PacketLog & MQTT Observer',
        items: [
          <><strong>Die Standardwerte von <code>dc.gate</code> sind jetzt Schwelle 5 % und Hysterese 2</strong> (vorher 35 und 10), damit Floods zwischen Regionen wegfallen, lange bevor die Sendezeit pro Stunde knapp wird. Nodes, die 35 gespeichert haben, behalten den Wert. Das Gate bleibt standardmäßig aus.</>,
          <><strong>Du kommst von einem Build vor dem 19. Oktober 2026? Gib <code>set dc.gate.hyst 2</code> ein</strong>, auch wenn du <code>dc.gate</code> erst später einschaltest. Die alte Hysterese von 10 bleibt erhalten, und mit der neuen Schwelle von 5 würden gesperrte Regionen nie wieder öffnen. Neue Nodes sind nicht betroffen.</>,
          <><strong>Paketfilter</strong>: <code>\s</code> in einem Absender- oder Textmuster steht für ein Leerzeichen, einen Tab oder Zeilenumbruch, auch auf Companions. <code>filter sender add .&#123;0,64&#125;\s</code> blockiert Namen, die auf ein Leerzeichen enden. Früher war es ein einfaches <code>s</code>.</>,
          <>Paketfilter in den Dev-Builds für Repeater und Companion: Ein blockiertes Pfad-Präfix mit mehr als 2 Hex-Ziffern verwirft keinen Verkehr mit 1-Byte-Pfaden mehr. Füge zusätzlich das 2-stellige Präfix hinzu, wenn du das willst. PacketLog und MQTT Observer machten das schon so.</>,
          <>Noch nicht auf Hardware getestet.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-05',
        title: 'MQTT Observer',
        items: [
          <>Auf den Stand von <Doc href="https://github.com/agessaman/MeshCore/tree/observer-firmware">agessaman observer-firmware</Doc> gebracht, von der der DMC-Observer ein Fork ist. Auf Boards mit PSRAM können jetzt <strong>alle 6 MQTT-Slots</strong> gleichzeitig aktiv sein (bisher 5), nach einem 25-Stunden-Dauertest auf einem Heltec V4. Ohne PSRAM bleibt es bei 2.</>,
          <>Web-Konfigurationsportal: ein neues Admin-Passwort, das die Firmware ablehnt (gleich dem Gast- oder Nur-Lese-Passwort), zeigt jetzt einen Fehler statt OK, und <code>get ro.password</code> wird dort wie die anderen Passwörter maskiert.</>,
          <>Noch nicht auf Hardware getestet.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-04',
        title: 'Repeater & PacketLog',
        items: [
          <><strong>Mesh-Uhrsync</strong> (<code>clock mesh</code>, standardmäßig aus): ein Repeater ohne GPS, NTP oder gepufferte Uhr stellt seine Uhr nach den Zeitstempeln signierter Adverts, sobald ein Quorum verschiedener Nodes übereinstimmt (<code>quorum</code> 3-16, <code>window</code> 10-3600 s, <code>timeout</code> 10-1440 min). Eine Uhr, die schon gestellt war, von einem Admin oder per GPS gestellt wurde, wird nie überschrieben: der Status zeigt <code>standby</code>. Eine per Mesh gestellte Uhr ist plausibel, nicht verbindlich. <Doc href={DOCS.cli}>CLI-Befehle</Doc>.</>,
          <><strong>Paketfilter</strong>: das Advert-Fenster pro Absender nutzt jetzt einen festen Bloom-Cache von 4 KB für 2048 Absender pro Fenster (<code>cache N/2048</code>) und verpasst nie eine Wiederholung. Neu: <strong>private beobachtete Kanäle</strong> per Schlüssel (<code>filter watch add &lt;name&gt; &lt;32|64 hex&gt;</code>; der Schlüssel wird nie wieder angezeigt), <strong>Ausnahmen</strong>, die einen Absender an den Absender- und Textregeln vorbeilassen (<code>filter allow add|remove|list</code>), ein <strong>Mindest-SNR</strong> zum Weiterleiten eines Floods (<code>filter snr &lt;dB&gt;|off</code>, in Viertel-dB-Schritten) und eine <strong>Mustersyntax</strong> für Absender- und Textregeln (<code>[a-z]</code>, <code>x&#123;n,m&#125;</code>, <code>.&#123;n,m&#125;</code>, <code>a|b</code>, <code>$</code>, <code>\c</code>). Neue Statistikthemen <code>allow</code> und <code>snr</code>. <Doc href={DOCS.packetFilter}>Paketfilter-Referenz</Doc>.</>,
          <><strong>Stromsparen beim Empfang</strong> (<code>set radio.rxps off|1|2|3</code>): auf SX1262, SX1268 und LLCC68 schläft das Funkmodul zwischen Hörfenstern, die so bemessen sind, dass eine Präambel immer erkannt wird. <code>set cpu.freq default|80|160|240</code> setzt den ESP32-Takt. Andere Boards antworten <code>unsupported</code>. <Doc href={DOCS.rxps}>RX power save</Doc>.</>,
          <><strong>Zweites Preset</strong> (<code>radio2</code>, standardmäßig aus): ein Repeater mit einem LoRa-Chip besucht in kurzen, geplanten Fenstern ein zweites Preset, um dort zu hören und, je nach Einstellung, Adverts und Gruppenkanäle zwischen den beiden Netzen zu übertragen. DMs, ACKs, Pfade und Traces gehen nie über. Es ist keine Brücke: mit einem Funkmodul hört er das zweite Preset nur während seiner Fenster (etwa 5% der Zeit), daher kommen Adverts meist durch, einzelne Kanalnachrichten meist nicht. Während eines Fensters wird das Heimpreset nicht gehört, also nicht für einen Backbone-Hop.</>,
          <><strong>Fleet-Jobs</strong> (<code>fleet</code>, standardmäßig aus): eine mit Ed25519 signierte Nachricht auf einem privaten Fleet-Kanal führt ein kurzes CLI-Skript auf vielen angemeldeten Repeatern zugleich aus, ausgewählt per Tags, mit Stufen pro Schlüssel, Schutz vor Wiederholung und optionalen Acks. <Doc href={DOCS.fleet}>Fleet-Referenz</Doc>.</>,
          <><strong>Batteriesperre</strong> (<code>set bat.gate on</code>, standardmäßig aus): unter der Abschaltspannung (Standard 3400 mV) leitet der Repeater keinen fremden Verkehr mehr weiter, bleibt aber erreichbar, und setzt bei der Fortsetzungsspannung (Standard 3600 mV) wieder fort. Fleet-Acks werden nicht gesendet, solange er gesperrt ist.</>,
          <>USB Setup in dieser Toolbox hat für jede dieser Funktionen ein Panel. Noch nicht auf Hardware getestet.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-04',
        title: 'MQTT Observer',
        items: [
          <>Alle Repeater-Funktionen vom 4. Dezember, per MQTT veröffentlicht. Das Thema <code>filter</code> bekommt <code>totals.snr</code>, <code>totals.allow</code>, <code>snr.min_db</code>, <code>allow[]</code>, <code>watch_private[]</code> (nur Namen, nie der Schlüssel) und die Blöcke <code>clock_mesh</code>, <code>radio2</code>, <code>fleet</code> und <code>battery_gate</code>. Das Thema <code>config</code> bekommt <code>radio.rxps</code>, <code>power.cpu_freq</code>/<code>cpu_mhz</code>, <code>clock_mesh</code>, <code>radio2</code>, <code>fleet.enabled</code> und <code>battery_gate</code>; Fleet-Schlüssel und das Kanalgeheimnis werden nie veröffentlicht. <Doc href={DOCS.packetFilter}>Paketfilter-Referenz</Doc>.</>,
          <>SNMP: die Batteriesperre unter <code>.11.1</code>-<code>.11.7</code> (nur Repeater).</>,
          <>Observer-Builds lehnen <code>cpu.freq 80</code> ab: WLAN, TLS und die Web-Konfiguration brauchen 160 MHz oder mehr. Sobald ein NTP-Server geantwortet hat, zieht sich der Mesh-Uhrsync zurück (<code>standby (NTP)</code>).</>,
          <>Noch nicht auf Hardware getestet.</>,
        ],
      },
      {
        version: 'v1.19.0',
        date: '2026-12-04',
        title: 'Alle DMC-Branches',
        items: [
          <>Stabiles Release auf Upstream-MeshCore <strong>v1.19.0</strong>: Repeater, PacketLog-Repeater, MQTT-Repeater, MQTT-Room-Server und Companion-Filter. Companion Observer v1.19.0 ist ein Pre-Release. Im Flasher erscheinen sie als <strong>1.19.0 (stabil)</strong>.</>,
          <>Boards: Repeater und PacketLog je 103, MQTT-Repeater und MQTT-Room-Server je 35, Companion-Filter 115, Companion Observer 5.</>,
          <>Enthalten sind die Dev-Änderungen vom 1. bis 3. Dezember: Upstream v1.19.0 (Nur-Lese-Passwort, die GPS- und Anzeigebefehle des Companions, Heltec MeshPocket V2), der Paketfilter, der blockierte Kanäle am Schlüssel erkennt, samt seinen Korrekturen, und der <strong>Hardware-Watchdog für nRF52</strong>, der den Dev-Builds vom 3. Dezember noch fehlte. Die MQTT-Builds haben dazu die Observer-Änderungen vom 1. und 3. Dezember: die Adressprüfung beim Pull-OTA, <code>radio.watchdog</code> auf Room-Servern, die Korrektur von <code>timezone.offset</code> und den Abgleich mit agessaman observer-firmware.</>,
          <>Nicht in diesem Release: die Dev-Funktionen vom 4. Dezember (Mesh-Uhrsync, die Erweiterungen des Paketfilters, Stromsparen beim Empfang, zweites Preset, Fleet-Jobs, Batteriesperre). Sie bleiben vorerst im Dev-Kanal.</>,
          <>Companion-Filter: der Empfangsfilter ist aus, bis <code>filter on</code> gesetzt ist. Wer von Meshcomod kommt, flasht das App update statt des Full flash, damit die Einstellungen erhalten bleiben.</>,
          <>Releases: <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-v1.19.0">Repeater</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-packetlog-v1.19.0">PacketLog</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-mqtt-v1.19.0">Repeater MQTT</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-room-server-mqtt-v1.19.0">Room Server MQTT</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-companion-v1.19.0">Companion Filter</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-companion-observer-v1.19.0">Companion Observer</Doc>.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-03',
        title: 'Alle DMC-Branches',
        items: [
          <>Upstream MeshCore <strong>v1.19.0</strong> in <code>dmc-dev</code>, <code>dmc-observer-dev</code> und <code>dmc-dev-packetlog</code> zusammengeführt. Die rollenden Dev-Builds wurden darauf neu gebaut und erscheinen im Flasher als <strong>1.19.0.1-dev</strong>. <Doc href="https://blog.meshcore.io/2026/12/03/release-1-19-0">Upstream-Release-Notes</Doc>.</>,
          <>Neu von Upstream: ein <strong>Nur-Lese-Passwort</strong> für Repeater und Sensoren (<code>set ro.password</code>; ohne Wert wird das Passwort gelöscht). Gast- und Nur-Lese-Logins werden nie gespeichert und können gespeicherte Logins nicht aus der Liste verdrängen, und Admin-, Gast- und Nur-Lese-Passwort müssen sich alle unterscheiden. Sensoren beachten jetzt auch <code>guest.password</code>.</>,
          <>Ebenfalls von Upstream: die Companion-CLI bekommt die GPS-Befehle, <code>adc.multiplier</code>, <code>ble.name</code>, <code>buzzer</code> und die <code>ui.*</code>-Anzeigeeinstellungen. Neues Board: <strong>Heltec MeshPocket V2</strong> in den Repeater-, PacketLog- und Companion-Filter-Builds.</>,
          <>nRF52-Companions und -Repeater bekommen einen <strong>Hardware-Watchdog</strong>: ein Knoten, der 30 Sekunden hängt, startet sich selbst neu, statt zu warten, bis jemand Reset drückt. Ein Companion, der an einer beschädigten Datei <code>/adv_blobs</code> hängt, legt sie neu an; hängt er danach wieder, überspringt er die Datei bis zu einem vollständigen Stromverlust, sodass nur das Teilen und Exportieren des gespeicherten Adverts eines Kontakts nicht mehr geht. Am 3. Dezember nach den Dev-Builds dieses Tages zusammengeführt: es kommt mit dem nächsten Dev-Build.</>,
          <>Noch nicht auf Hardware getestet.</>,
        ],
      },
      {
        version: 'v1.19.0.1 · dev',
        date: '2026-12-03',
        title: 'MQTT Observer',
        items: [
          <>Auf den Stand von agessaman observer-firmware gebracht. Telemetrie-Abonnements sind robuster: ein zu kurzer Datensatz kann nicht mehr über seinen Puffer hinaus lesen oder schreiben, die Luftfeuchtigkeit wird in der richtigen Größe gelesen (sie verschob jeden folgenden Wert), und die Sensormessung alle 60 Sekunden pausiert nicht mehr, wenn die Uhr zurückgestellt wird.</>,
          <>Das Web-Konfigurationsportal erreicht WCAG-AA-Kontrast im dunklen und hellen Modus, mit Hinweistext von mindestens 12 px. ThinkNode M7: ohne Ethernet-Kabel wechselt der Start jetzt nach 0,75 s statt nach 8 s auf WLAN.</>,
          <>Zwei neue Broker-Presets (insgesamt 44).</>,
          <><strong>Fix:</strong> <code>set timezone.offset</code> speicherte 0 für einen negativen Wert wie <code>-5</code> und machte aus 268 eine 12. Es nimmt jetzt ganze Stunden von -12 bis +14 mit optionalem Vorzeichen; andere Eingaben ergeben einen Fehler und lassen die Einstellung unverändert.</>,
          <>Die CLI-Doku nennt die richtigen Lüfter-Standardwerte des T-Beam 1W: <code>fan.lo</code> 30 und <code>fan.hi</code> 36 °C (dort stand 45 und 60). <Doc href={DOCS.cli}>CLI-Befehle</Doc>.</>,
          <>Noch nicht auf Hardware getestet.</>,
        ],
      },
      {
        version: 'v1.18.0.1 · dev',
        date: '2026-12-01',
        title: 'Paketfilter',
        items: [
          <><strong>Blockierte Kanäle werden am Schlüssel erkannt</strong>: <code>filter channel add</code> verglich nur den Kanal-Hash von einem Byte, dadurch verwarf jeder Eintrag auch etwa 1 von 256 fremden Kanälen. Jetzt wird auch der Kanalschlüssel geprüft. Mit älterer Firmware gespeicherte Einträge bekommen das nach dem Update. <code>filter channel add hash &lt;Name&gt;</code> behält den alten Vergleich; <code>filter channel list</code> markiert diese Einträge, z. B. <code>#test (5c hash)</code>. <Doc href={DOCS.packetFilter}>Referenz Paketfilter</Doc>.</>,
          <><strong>Fix:</strong> die Malformed-Prüfung verwirft keine privaten Kanäle mehr, deren Hash-Byte zufällig dem von Public entspricht.</>,
          <><strong>Fix:</strong> das Ratenlimit für Gruppentext greift zuletzt, damit Verkehr, den Kanalliste, Altersgrenze oder Regeln ohnehin verwerfen, das Budget der anderen Kanäle nicht mehr aufbraucht.</>,
          <><strong>Fix:</strong> <code>filter hops</code>, <code>rate</code> und <code>hash</code> lehnen Zahlen außerhalb des Bereichs ab, statt sie überlaufen zu lassen (<code>filter hops 3 300</code> speicherte 44), und <code>filter malformed</code> antwortet auf ein falsches Argument.</>,
          <><strong>Fix:</strong> Kanalnamen mit mehr als 31 Zeichen werden abgelehnt. Vorher wurden sie abgeschnitten; ein abgeschnitten gespeicherter Name bleibt so, also entfernen und den richtigen hinzufügen.</>,
          <>Die Statistiken (<code>filter stats channel|path|sender|text</code>, <code>filter count</code>) haben nun ein Leerzeichen nach jedem Komma. Das gilt auch für den Companion-Filter.</>,
          <>Noch nicht auf Hardware getestet.</>,
        ],
      },
      {
        version: 'v1.18.0.1 · dev',
        date: '2026-12-01',
        title: 'MQTT Observer',
        items: [
          <><strong>Pull-OTA</strong> akzeptiert nur ein Image vom selben Server, über https und unter dem Firmware-Pfad des eigenen Kanals. Alles andere ergibt <code>ERR: manifest file URL not allowed</code>. Eine eigene <code>OTA_MANIFEST_BASE_URL</code> muss auf <code>/v</code> enden, mit den Images unter <code>/fw/</code> daneben.</>,
          <><strong>Fix:</strong> <code>set radio.watchdog</code> wirkt jetzt auf Room-Servern; es antwortete OK, blieb aber bei 5 Minuten. <strong>Ein dort früher gesetzter Wert gilt nach dem Update</strong>, auch <code>0</code> (aus).</>,
          <>Die Anleitung erklärt den WLAN-Trennungsgrund 2 (<code>auth expired</code>): versuche <code>set wifi.txpower 20</code>. <Doc href={DOCS.mqttImpl}>MQTT-Implementierungsanleitung</Doc>.</>,
          <>Noch nicht auf Hardware getestet.</>,
        ],
      },
      {
        version: 'v1.18.0.1',
        date: '2026-11-23',
        title: 'Alle DMC-Branches',
        items: [
          <>Pre-Release aller sechs DMC-Sets: Repeater, PacketLog-Repeater, MQTT-Repeater, MQTT-Room-Server, Companion-Filter und Companion Observer. LilyGo-T3-STM32-Boards sind nicht dabei: die Firmware passt nicht mehr.</>,
          <>Boards: Repeater und PacketLog je 102, MQTT-Repeater und MQTT-Room-Server je 35, Companion-Filter 114, Companion Observer 5. Die unten aufgeführten Änderungen des Dev-Kanals sind enthalten.</>,
          <>Upstream MeshCore <code>dev</code> zusammengeführt: der Anzeige-Code von Companions, Repeatern und Room-Servern wurde neu geordnet, Repeater können Sensor-Telemetrie senden, und RAK-Boards stellen die Uhr über ein I2C-GPS.</>,
          <>Releases: <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-v1.18.0.1">Repeater</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-packetlog-v1.18.0.1">PacketLog</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-mqtt-v1.18.0.1">Repeater MQTT</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-room-server-mqtt-v1.18.0.1">Room Server MQTT</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-companion-v1.18.0.1">Companion Filter</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-companion-observer-v1.18.0.1">Companion Observer</Doc>.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-22',
        title: 'Companion Observer (neu)',
        items: [
          <>Neue <strong>Companion-Observer</strong>-Firmware: ein WLAN-Companion-Radio und ein MQTT-Observer in einem Image. Die MeshCore-App verbindet sich über WLAN (TCP-Port 5000), während gehörte Pakete an die MQTT-Broker gehen. Boards: Heltec V3, Heltec V4, Heltec V4 Expansion Kit, Xiao S3 WIO und Waveshare S3 LR1121 (<code>*_companion_observer_wifi</code>). <Doc href={DOCS.compObs}>Companion-Observer-Anleitung</Doc>.</>,
          <>Eingerichtet wird mit denselben Befehlen wie beim Repeater-Observer (<code>set wifi.ssid</code>, <code>set mqtt1.preset</code>, <code>set mqtt.iata</code>, ...) über die serielle USB-Konsole, die Befehlszeile der App oder Remote-Admin. Er teilt <code>/mqtt.json</code> und die Knoten-Identität mit dem Repeater-Observer, beim Hin- und Herflashen bleiben Broker, WLAN, IATA und öffentlicher Schlüssel also erhalten. Hat der Companion seine Einstellungen gespeichert, startet ein zurückgeflashter Repeater mit seinen eigenen Einstellungen auf Build-Standard, <strong>einschließlich des Admin-Passworts</strong>: setze es neu.</>,
          <>Enthält den DMC-<strong>Empfangsfilter</strong> (<code>filter ...</code>). Er ändert nur, was die App zeigt und was wiederholt wird; der Observer lädt weiterhin jedes gehörte Paket hoch. <Doc href={DOCS.companionFilter}>Referenz Companion-Filter</Doc>.</>,
          <>Nicht enthalten: Pull-OTA, SNMP, das Webportal, Störungsmeldungen, MQTT-Self-Heal und Nachbar-Veröffentlichung. Heltec V3 (ohne PSRAM) ist auf 150 Kontakte und 2 MQTT-Slots begrenzt; Boards mit PSRAM behalten 350 Kontakte.</>,
          <>Builds melden <code>vX.Y.Z[-dev]-dutchmeshcore.nl-comp-obs-&lt;hash&gt;</code>. Releases: das rollende <code>dmc-companion-observer-dev</code> und <code>dmc-companion-observer-vX.Y.Z</code>, zu flashen aus der neuen Gruppe <strong>DutchMeshCore Companion Observer Firmware</strong> im Flasher, sobald das erste gebaut ist. <strong>Noch nicht auf Hardware getestet.</strong></>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-22',
        title: 'MQTT Observer',
        items: [
          <>Auf den Stand der agessaman Observer-Firmware gebracht. Neues optionales <strong>Self-Heal</strong> (<code>set mqtt.selfheal on</code>): hängt MQTT in einem Zustand, den nur ein Neustart löst, sendet der Knoten eine Meldung und startet eine Minute später neu, nach jedem Self-Heal-Neustart mit längerer Wartezeit. <code>get mqtt.selfheal</code> zeigt die letzte Ursache.</>,
          <><strong>Absturzberichte</strong>: nach einem Absturz zeigt <code>get crash</code> den Task und Backtrace aus dem Core-Dump im Flash, und die nächste veröffentlichte MQTT-Statusmeldung trägt ihn einmal mit; <code>clear crash</code> löscht ihn. Statusmeldungen enthalten außerdem <code>heap_min</code> und <code>reset_reason</code>, und <code>get mqtt.stacks</code> zeigt den freien Stack pro MQTT-Task.</>,
          <>ESP32-S3-Observer ohne PSRAM nutzen einen kleineren TLS-Sendepuffer (4 KiB statt 16), etwa 12 KiB weniger internes RAM pro Broker.</>,
          <>Neu: <code>set mqtt.breaker.interval</code> (10-30 min, Standard 30): wie oft ein Slot, der das Neuverbinden aufgegeben hat, seinen Broker erneut versucht.</>,
          <>Nachbar-Veröffentlichung: der neue Standard <code>mqtt.neighbors auto</code> sendet die Tabelle nur an Slots, deren Preset sie anfordert, und <code>set mqttN.neighbors auto|on|off</code> überschreibt das pro Slot. Knoten, die die Einstellung nie geändert oder auf off hatten, wechseln auf <code>auto</code>.</>,
          <>WLAN verbindet sich mit dem stärksten Access Point, wenn sich mehrere eine SSID teilen, DNS-Abfragen laufen jetzt im lwIP-Thread, und das Webportal kann Port 80 direkt nach einem Stopp wieder belegen. Neue Broker-Presets <code>comchan</code> und <code>virginiamesh</code> (insgesamt 42). <Doc href={DOCS.mqttImpl}>MQTT-Implementierungsleitfaden</Doc>.</>,
          <><strong>Fix:</strong> auf Companion-Builds vom Observer-Branch gingen Filterregeln in <code>/cfilter.json</code> beim Neustart verloren, weil der strengere JSON-Parser ihre rein numerischen Schlüssel ablehnte. Behoben.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-15',
        title: 'Alle DMC-Branches',
        items: [
          <>Upstream-MeshCore <code>dev</code> für zwei Sicherheitsfixes zusammengeführt: ein Remote-CLI-Befehl (etwa eine <code>regions</code>-Abfrage mit Präfix) konnte über den Antwortpuffer hinaus schreiben und einen Repeater, Room Server oder Sensor abstürzen lassen, und der MicroNMEA-GPS-Parser konnte über seinen Puffer hinaus lesen.</>,
          <>Ebenfalls von upstream: überarbeitete GPS-Behandlung (Aktualisierungsintervall, Fence, Timeout für den ersten Fix), mDNS, ein Absturzschutz im Companion und der CC310-Mutex-Workaround.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-04',
        title: 'Alle DMC-Branches',
        items: [
          <><code>filter age</code> verwirft jetzt auch Nachrichten, die zu weit in der <strong>Zukunft</strong> datiert sind, mit derselben Grenze in beide Richtungen: mit <code>filter age 60</code> fällt alles weg, was mehr als eine Stunde hinter oder vor der Uhr liegt. Spam, der Tage vorausdatiert war, kam vorher durch. Gilt für den Repeater-Filter und den Companion-Filter. Ein Absender, dessen Uhr um mehr als die Grenze vorgeht, wird jetzt ebenfalls verworfen.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-11-01',
        title: 'Alle DMC-Branches',
        items: [
          <>ESPAsyncWebServer auf 3.11.2 aktualisiert, wegen zwei Schwachstellen im Multipart-Parser (CVE-2026-54571, CVE-2026-62966) auf dem OTA-Upload-Pfad des Webservers (<code>start ota</code>).</>,
          <>Observer: <strong>IPv6</strong> an der WLAN-Station. MQTT verbindet zuerst über IPv6 und fällt nach zwei fehlgeschlagenen Verbindungen für 15 min auf IPv4 zurück. <code>set wifi.ipv6 on|off</code> (Standard on); <code>get link.status</code> zeigt die IPv6-Adresse. DNS kommt weiterhin über DHCPv4. Noch nicht in einem IPv6-Netz getestet.</>,
          <>Observer: auf den Stand der agessaman Observer-Firmware gebracht: <code>set wifi.txpower 2-20|default</code> (Grenze der WLAN-Sendeleistung), ein Regionscode pro Slot mit <code>set mqttN.iata</code> und die Presets <code>sacmesh</code> und <code>upstatemesh</code>.</>,
          <>Observer-<strong>Fix</strong>: <code>set mqttN.extras</code> bleibt jetzt wirklich nach einem Neustart erhalten (der Fix vom 2026-10-19 hatte das übersehen). Vor diesem Build getroffene Einstellungen wurden nie gespeichert, setze sie also neu.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-10-19',
        title: 'Alle DMC-Branches',
        items: [
          <><strong><code>dc.gate</code> misst jetzt den echten TX-Duty-Cycle</strong>: den Anteil der Uhrzeit, in dem der Repeater in den letzten 60 Sekunden gesendet hat, nicht einen Anteil des Duty-Cycle-Budgets. Die Standardschwelle sinkt von 70 auf <strong>35</strong> (Hysterese bleibt 10, Regionen öffnen also unter 25 % wieder). <strong>Nach dem Update beginnt die Schwelle bei 35</strong>: ein auf einem früheren Build gesetzter Wert war ein Budget-Prozentsatz und wird nicht übernommen, prüfe also <code>get dc.gate.thresh</code>, falls du ihn geändert hattest. Auf einem 1-%-Subband ist 10-15 eine bessere Schwelle.</>,
          <>Floods mit Transportcode 0 befolgen jetzt <code>region denyf *</code>, <code>flood.max.unscoped</code> und <code>dc.gate</code>, genau wie Floods ohne Scope. Vorher konnte ein modifizierter Client sie mit Code 0 umgehen.</>,
          <><strong>Packet-Filter</strong>: <code>filter on</code> wendet die Standard-Ratenlimits jetzt sofort an, auch auf einem Repeater, der nie Filtereinstellungen gespeichert hat, und <code>filter reset</code> setzt jetzt auch die aktiven Limits zurück.</>,
          <><strong>SenseCAP Solar P1-Pro</strong> (Repeater, Room Server, Companion): das GPS wird einmalig standardmäßig eingeschaltet, auch nach einem OTA-Update; ein späteres <code>gps off</code> bleibt bestehen. Nicht auf dem MQTT-Observer-Branch.</>,
          <>Observer: <code>set mqtt.config</code>, <code>mqtt.filter.interval</code> und <code>mqttN.extras</code> bleiben jetzt nach einem Neustart erhalten.</>,
        ],
      },
      {
        version: 'v1.18.0 · dev',
        date: '2026-10-15',
        title: 'Alle DMC-Branches',
        items: [
          <>Upstream-MeshCore <strong>v1.18.0</strong> in <code>dmc-dev</code>, <code>dmc-observer-dev</code> und <code>dmc-dev-packetlog</code> zusammengeführt. Die rollierenden Dev-Builds wurden darauf neu gebaut und erscheinen als <strong>1.18.0-dev</strong> im Flasher. <Doc href="https://blog.meshcore.io/2026/10/15/release-1-18-0">Upstream-Release-Notes</Doc>.</>,
          <>Neue Upstream-Befehle <code>power</code> (Status von Batterie und Stromversorgung) und <code>gps diag</code>.</>,
          <><strong>RAK3112</strong>-Fixes: Octal-PSRAM aktiviert, Batteriespannungsmessung korrigiert, übrig gebliebene Heltec-V3-Pins entfernt.</>,
          <>Observer: auf den Stand der agessaman-observer-Firmware gebracht. <strong>ThinkNode M7</strong> nutzt nun bevorzugt sein eingebautes Ethernet mit WLAN als Rückfall (<code>get link.status</code> / <code>link.diag</code> / <code>link.dns</code>), neu <code>set mqtt.advert.verify on|off</code>, um Adverts mit ungültiger Signatur zu überspringen, <code>stop ota</code> zum Beenden einer untätigen manuellen OTA-Sitzung, strengere Prüfung von NTP-Antworten und drei neue Broker-Presets (<code>ntxmesh</code>, <code>bsmesh</code>, <code>marwoj</code>).</>,
          <><code>ota branch</code> nennt die Kanäle nun <strong>prod</strong> / <strong>beta</strong>; <code>stable</code> und <code>dev</code> funktionieren weiter als Alias. T-Beam-1W-Builds erhalten eine Lüftersteuerung (<code>get fan</code>, <code>set fan on|off|auto</code>, <code>fan.lo</code> / <code>fan.hi</code>).</>,
          <>PacketLog: serielles Paket-Logging auf dem Waveshare-S3-LR1121-Repeater und -Room-Server aktiviert.</>,
        ],
      },
      {
        version: 'v1.17.1-dev · Repeater & PacketLog',
        date: '2026-10-14',
        title: 'Repeater (Dev-Kanal)',
        items: [
          <>Neue rollierende <strong>Dev-Vorabversionen</strong> für den normalen DMC-Repeater und die PacketLog-Builds, neben dem Dev-Kanal des MQTT-Observers. Flashe die <strong>1.17.1-dev</strong>-Builds über die Gruppen DutchMeshCore Firmware und PacketLog im Flasher. <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-dev">Release: dmc-repeater-dev</Doc> · <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-packetlog-dev">dmc-repeater-packetlog-dev</Doc>.</>,
          <>Dev-Builds melden ihre Version als <code>v1.17.1-dev-dutchmeshcore.nl-&lt;hash&gt;</code> (neue <code>DMC_CHANNEL</code>-Build-Markierung); stabile Builds bleiben unverändert.</>,
          <>Erweiterungen des <strong>Paketfilters</strong>: <code>filter dryrun</code> (Drops zählen, aber weiterleiten), ein <strong>Advert-Fenster</strong> pro Absender (<code>filter advert &lt;Stunden&gt;</code>), blockierte <strong>Pfad-Präfixe</strong> (<code>filter path</code>), <strong>Absender- und Textregeln</strong>, die einen Bot blockieren, drosseln oder dosieren (<code>filter sender</code> / <code>filter text</code>, lesbare Kanäle über <code>filter watch</code>), ein <strong>maximales Nachrichtenalter</strong> (<code>filter age</code>) und Statistiken zur gesparten Sendezeit (<code>filter stats air</code>). <Doc href={DOCS.packetFilter}>Referenz Paketfilter</Doc>.</>,
          <><code>set dc.gate</code> akzeptiert nun <code>on</code> / <code>off</code> (und lehnt andere Werte ab, statt still abzuschalten), und die Doku stellt klar, dass die <code>dc.gate</code>-Schwelle ein Anteil des <strong>Duty-Cycle-Budgets</strong> ist, nicht der Uhrzeit.</>,
        ],
      },
      {
        version: 'v1.17.1.01',
        date: '2026-09-11',
        title: 'Repeater',
        items: [
          <>Alle DMC-Repeater-Funktionen auf <code>dmc-dev</code> über Upstream-<code>dev</code> zusammengeführt: Drop-<strong>Statistiken</strong> des Filters (<code>filter stats</code>) und die <strong>weiche Grenze</strong> für Ratenlimits (<code>filter rate &lt;Typ&gt; &lt;Limit&gt; &lt;secs&gt; [soft]</code>).</>,
          <><strong>Duty-Cycle-Regionen-Gating</strong> (<code>dc.gate</code>) ist nicht mehr nur für den Observer: der normale Repeater hat es auch.</>,
          <>Neu <code>set dutycycle auto</code> (Standard): das Limit folgt der eingestellten Frequenz nach der ETSI-Tabelle für 863-870 MHz, z. B. 10% bei 869,4-869,65 MHz.</>,
        ],
      },
      {
        version: 'v1.17.1-dev',
        date: '2026-09-14',
        title: 'MQTT Observer (Dev-Kanal)',
        items: [
          <>Neue rollierende <strong>Dev-Vorabversion</strong> der MQTT-Observer-Firmware, basierend auf Upstream-MeshCore <strong>v1.17.1</strong> (<code>dmc-observer-dev</code>). Flashe die neuen <strong>1.17.1-dev</strong>-Builds über die Gruppe <strong>DutchMeshCore-MQTT-Firmware</strong> im Flasher. <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/observer-mqtt-dev">Release: observer-mqtt-dev</Doc>.</>,
          <>Neuer Gerätebefehl <code>ota branch [stable|dev|default]</code>: Wechsle zur Laufzeit den OTA-Kanal, aus dem ein Knoten Updates bezieht (persistent, ohne erneutes Flashen). Ein vom Dev-Kanal geflashter Knoten erhält weiterhin Dev-Updates, bis du ihn mit <code>ota branch stable</code> zurückstellst.</>,
          <>Der Dev-Kanal wird von <code>ota.dutchmeshcore.nl</code> bereitgestellt und ist ein <strong>rollierender</strong> Tag (Assets werden an Ort und Stelle ersetzt), daher melden Builds ihre Version als <code>v1.17.1-dev-…-observer-mqtt-&lt;hash&gt;</code>.</>,
        ],
      },
      {
        version: 'v1.17.1 · PacketLog',
        date: '2026-08-19',
        title: 'Repeater PacketLog',
        items: [
          <>Neue <strong>DutchMeshCore Repeater PacketLog</strong>-Builds: die DMC-Repeater-Firmware mit Logging pro Paket für RX/TX (<code>MESH_PACKET_LOGGING</code>) auf die serielle USB-Konsole, für alle 88 Repeater-Boards. Ermöglicht einem externen Tool – etwa einer <strong>MC-zu-MQTT</strong>-bridge oder einem Logger – das Einlesen von Live-Paketdaten über die serielle Schnittstelle, ohne den MQTT-Stack auf dem Gerät. <Doc href="https://github.com/Dutch-MeshCore/MeshCore/releases/tag/dmc-repeater-packetlog-v1.17.1">Release: dmc-repeater-packetlog-v1.17.1</Doc>.</>,
          <>Gebaut auf der Nicht-MQTT-Basis <code>dmc-dev</code>, daher ist der <strong>Paketfilter</strong> zur Laufzeit (<code>filter</code>-CLI) enthalten. Companion- und room-server-Builds sind unverändert. Flashe sie über die neue Gruppe <strong>DutchMeshCore-PacketLog-Firmware</strong> im Flasher.</>,
        ],
      },
      {
        version: 'v1.17.1',
        date: '2026-08-14',
        title: 'MQTT Observer',
        items: [
          <>Upstream-MeshCore <strong>v1.17.1</strong> in den observer-Branch zusammengeführt, sodass Knoten nun <code>v1.17.1</code> als Version melden (zuvor konnte man nur am Commit-Hash erkennen, dass ein Build der neueste war). <Doc href={DOCS.branch}>Branch: dmc-observer-dev</Doc>.</>,
          <><strong>Fix für Scoped-Reply-Routing</strong>: Antworten werden nicht mehr verworfen, wenn <code>flood.max.unscoped</code> niedrig ist.</>,
          <>Neuer Befehl <code>radio.fem.txgain on|off</code> und ein Fix, damit <code>radio.fem.rxgain</code> erhalten bleibt, für Boards mit einer steuerbaren FEM-PA (Station G3). Das Toolbox-USB-Setup verwaltet bereits beides.</>,
          <>Weitere Upstream-Fixes zusammengeführt: nRF52-Radio-Entropie kombiniert mit dem CC310-Hardware-RNG, dazu Pin-Fixes für Heltec T1, Heltec MeshPocket und LilyGo T-Echo Lite.</>,
        ],
      },
      {
        version: 'v1.17.0',
        date: '2026-08-12',
        title: 'MQTT Observer',
        items: [
          <>Sauber auf Upstream-MeshCore <strong>v1.17.0</strong> neu aufgebaut als Zusammenführung der observer-Firmware und des DutchMeshCore-Forks (Branding, Boards, CI). <Doc href={DOCS.branch}>Branch: dmc-observer-dev</Doc>.</>,
          <>MQTT-observer-bridge: bis zu 6 Broker-Slots, 35 integrierte Broker-Presets und Veröffentlichung von status / packets / raw / TX / RX. <Doc href={DOCS.mqttImpl}>MQTT-Implementierungsleitfaden</Doc>.</>,
          <><strong>Paketfilter pro Broker</strong>: eine Allowlist pro Slot für MeshCore-Payload-Typen (<code>set mqttN.filter all|none|list</code>), sodass jeder Broker eine andere Paketmischung empfangen kann. <Doc href={DOCS.brokerFilter}>Referenz Filter pro Broker</Doc>.</>,
          <><strong>Nachbar-Erkennung</strong>: Veröffentliche die Zero-Hop-Nachbartabelle (SNR, Alter des letzten Empfangs, Region-Scopes) im <code>neighbors</code>-Topic, einmalig (<code>discover.scopes</code>) oder periodisch (<code>mqtt.neighbors</code>). <Doc href={DOCS.neighbours}>Referenz Nachbar-Erkennung</Doc>.</>,
          <><strong>Repeater-Paketfilter</strong> (RF): Verwerfe geflutete Pakete nach Hop-Anzahl, Rate pro Typ, Kanal, Path-Hash-Größe und fehlerhafte Gruppennachrichten. <Doc href={DOCS.packetFilter}>Referenz Paketfilter</Doc>.</>,
          <><strong>WebConfig</strong>-Captive-Portal auf dem Gerät, Radio-Watchdog, SNMP-Agent und Störungsmeldungen.</>,
          <>Pull-basiertes <strong>OTA</strong> auf DutchMeshCore-Releases ausgerichtet (<code>ota.dutchmeshcore.nl</code>); Standard-Broker-Slots <code>dutchmeshcore-1</code> / <code>dutchmeshcore-2</code> / <code>meshcore-analyzer-eu</code>, Zeitzone Europe/Amsterdam.</>,
          <>Heltec Wireless Tracker v1.1-Fixes (ST7735-HSPI-Guard, PA-Power-Guard, active-high VEXT) und Unterstützung für Boards ohne PSRAM (3 MQTT-Slots, Abstimmung für knappen Heap).</>,
          <>Die neuesten Upstream-Board- und Radio-Fixes zusammengeführt: Heltec T096-Pins, T-Echo Card TCXO, ProMicro-Pinmap, T-Beam Supreme S3 Display-Wiederherstellung, Station G3 externe FEM-Prefs, LR2021 Preamble / IRQ-Timeout.</>,
          <>Vollständige CLI-Referenz für jeden Befehl. <Doc href={DOCS.cli}>CLI-Befehle</Doc>.</>,
        ],
      },
    ],
    toolbox: [
      {
        version: 'Veraltete Informationen korrigiert',
        date: '2027-01-02',
        items: [
          <><a href="#/mqtt-cli">MQTT CLI</a>: Ein Slot wird geleert, bevor sein Preset in einen anderen wechselt, denn die Firmware lehnt ein Preset in zwei Slots ab. Ohne Flughafencode gibt es keine <code>XXX</code>-Zeile mehr, und unfertige Zeilen fehlen bei Alle kopieren. Zwei Broker-Presets ergänzt.</>,
          <><a href="#/cli-wiki">CLI Wiki</a>: clock mesh, Batteriesperre, radio2, Fleet und die Allow- und SNR-Regeln stehen jetzt als veröffentlicht in v1.19.0.1. Rund fünfzig Erklärungen sagen genauer, was ein Befehl tut, und das Nur-Lese-Passwort kam dazu.</>,
          <><strong>Regionen-Gating</strong>: Ein Repeater, der von v1.18.0.1 oder v1.19.0 aktualisiert wurde, behält die alten Werte 35 und 10. Stelle sie selbst auf 5 und 2.</>,
          <>Filterseiten: die Limits, die standardmäßig gelten, das längste Muster, und was auf dem stabilen Companion noch nicht geht. Das Beispiel für den ausgelasteten Repeater erhöht das Hop-Limit für Direktnachrichten nicht mehr.</>,
          <>Erste Schritte nennt beide DMC-Companion-Builds und die Funkeinstellung, die du zuerst ändern musst.</>,
        ],
      },
      {
        version: "Filterbefehle zum Kopieren, und Uploads, die sagen, was passiert ist",
        date: '2027-01-02',
        items: [
          <>Neue Seite <a href="#/filter-commands">Meistgenutzte Filterbefehle</a>: kopiere einen Befehl nach dem, was du tun willst, etwa einen Bot blockieren oder jemanden bremsen. Bei jedem steht, auf welcher Firmware er funktioniert und wie du ihn zurücknimmst, mit einer Tabelle aller Musterzeichen.</>,
          <><strong>Filtervorlagen</strong> und <strong>Einstellungen teilen</strong> nehmen jetzt die Dateien der anderen Seite an, und eine Sicherung der USB-Einstellungen. Name, Autor und Firmware sind nicht mehr Pflicht.</>,
          <>Lässt sich etwas aus einer Datei nicht verwenden, nennt die Seite es mit dem Grund, statt es stillschweigend wegzulassen.</>,
          <>Das Senden an ein Funkgerät geht nach einem Befehl ohne Antwort weiter. Danach wird das Funkgerät neu gelesen, und du siehst genau, was fehlt. Erneut versuchen sendet nur das.</>,
          <>Nach einem Import mit Dry-run zuerst sagt die Seite, dass der Filter noch nichts blockiert, mit einem Knopf zum Ausschalten.</>,
          <>Die Filterseiten nannten viele Funktionen Dev-Build, obwohl sie in der stabilen v1.19.0 oder v1.19.0.1 sind. Das ist korrigiert.</>,
        ],
      },
      {
        version: 'filter echo auf den Seiten für den Companion-Filter',
        date: '2027-01-02',
        items: [
          <>Die Seite <strong>Filter CLI</strong> hat die neue Einstellung, wenn du Companion wählst, und die Filteranleitung und die Befehlsliste erklären sie. Überall steht dabei, was sie nicht tut und was du verpassen kannst. Sie ist nicht in Filtervorlagen: Jeder schaltet sie selbst ein.</>,
        ],
      },
      {
        version: 'Filtervorlage für Companions: der neueste niederländische Spam',
        date: '2027-01-01',
        items: [
          <>Neue Vorlage <strong>Spam auf den niederländischen Kanälen, längere Regeln</strong>. Der Spam benutzt jetzt andere Namen: Vom Spam vom 28. bis 31. Dezember blendete die bestehende Vorlage 26% aus, die neue 55%. Sie blendet auch weniger Nachrichten von Menschen aus (0,14% statt 0,26%), aber auch weniger wiederholte Kopien (91% statt 93%). Fast die Hälfte des neuesten Spams kommt noch durch.</>,
          <>Sie braucht Companion-Firmware vom 31. Dezember 2026 oder neuer und passt nicht auf STM32. Nutzt du die bestehende Vorlage? Dann lösche zuerst deine Regeln.</>,
        ],
      },
      {
        version: 'Fotos über das Mesh: 14 Fotos, zwei Größen',
        date: '2026-12-31',
        items: [
          <>Die Seite <a href="#/mesh-photos">Fotos über das Mesh</a> handelte von einem Foto: dem größten, das wir kennen. Jetzt haben wir die ganze Geschichte des EU MeshCore Analyzers durchsucht und 14 gefunden, von 12 Absendern. Die Seite zeigt ein mittelgroßes Foto neben dem großen, und im Rechner kannst du wählen. Ein mittelgroßes Foto kostet mit SF7 so viel Sendezeit wie 54 gewöhnliche Nachrichten, das große 96.</>,
          <>Die Vorlage <strong>MeshWave-Fotos blockieren</strong> verwirft jetzt auch die kürzesten Stücke eines Fotos. Nutzt du sie schon? Dann lade sie neu. Vier der 14 Fotos waren nicht auf Public: Die Seite erklärt, wie dein Repeater auch einen anderen Kanal liest.</>,
          <>Auch neu: eine Messung an einem echten Repeater. Durch ein Foto kam er in einer Minute auf 15% Sendezeit, gegenüber 1,5% im Durchschnitt an diesem Tag.</>,
        ],
      },
      {
        version: 'Companion mit Webseite: mehr zu jedem Paket',
        date: '2026-12-31',
        items: [
          <>Neue Dateien der <a href="#/companion-web-test">Testfirmware</a>. Klicke auf der Seite Pakete auf ein Paket und du siehst den Frequenzfehler: wie weit neben der Frequenz deines Funkgeräts es gesendet wurde. Lange Pakete sind jetzt auch dabei. Die Filterseite fasst bis zu 64 Regeln für Absender und 64 für Texte, statt 8. In der Demo ist alles dabei.</>,
        ],
      },
      {
        version: 'Neue Seite: Fotos über das Mesh',
        date: '2026-12-31',
        items: [
          <>Die neue Seite <a href="#/mesh-photos">Fotos über das Mesh</a>, unter Anleitungen, zeigt, was ein Foto aus der App MeshWave kostet: so viel Sendezeit wie 96 gewöhnliche Nachrichten, auf jedem Repeater, der es weitergibt. Mit einem animierten Mesh, einem Rechner, was das Limit von 10% bedeutet und was du tun kannst.</>,
          <>Ein Schalter zeigt alles mit SF7 (Niederlande) oder SF8 (die meisten Länder in Europa). Mit SF8 kostet ein Foto 89 Sekunden Sendezeit statt 33, und in die 10% passen nur drei Fotos pro Stunde.</>,
        ],
      },
      {
        version: 'Filtervorlage: MeshWave-Fotos',
        date: '2026-12-31',
        items: [
          <>Neue Vorlage <strong>MeshWave-Fotos blockieren</strong>. Die App MeshWave sendet ein Foto über den Public-Kanal als eine Reihe von Textnachrichten: mehr als 50 für ein kleines Foto, manche davon von 62 Repeatern weitergegeben. Die Vorlage verwirft sie mit zwei Textregeln.</>,
          <>Gewöhnliche Nachrichten von MeshWave-Nutzern kommen durch. In 23 Stunden Public-Verkehr (10.496 Nachrichten) trafen die Regeln nur die Fotonachrichten. Fotos in privaten Kanälen und Direktnachrichten lassen sich nicht erkennen.</>,
        ],
      },
      {
        version: 'Frequenzabweichung in den MQTT-Nachrichten',
        date: '2026-12-31',
        items: [
          <>Die <a href="#/mqtt-cli">MQTT-Seite</a> beschreibt das neue Feld <code>freq_error</code>, die Befehlsliste enthält <code>mqttN.freqerror</code>, und die Demo der <a href="#/observer-settings">Einstellungsseite</a> hat die Einstellung auch.</>,
        ],
      },
      {
        version: 'Neue Seite: Teste den Empfangsfix 0x8A3 mit',
        date: '2026-12-29',
        items: [
          <>Testfirmware für Funkgeräte mit einem SX1262, für 57 Boards. Sie sollte weniger schwache Pakete verpassen, wenn ein starkes Signal in der Nähe ist. Die neue Seite <a href="#/rx-fix-test">Empfangsfix 0x8A3</a>, unter Firmware, erklärt, was sie behebt, was andere gemessen haben, wie du testest und wo du es meldest.</>,
        ],
      },
      {
        version: 'Demo: die Einstellungsseite des MQTT-Observers',
        date: '2026-12-29',
        items: [
          <>Probiere die Einstellungsseite des <a href="#/observer-settings">MQTT-Observers</a> in deinem Browser aus, ohne Node: die Seite eines Nodes in deinem Netz, und die erste Einrichtung eines neuen. Du liest dort auch, wie du sie auf deinem eigenen Node öffnest.</>,
        ],
      },
      {
        version: 'Neue Seite: Teste den Companion mit Webseite',
        date: '2026-12-29',
        items: [
          <>Testfirmware für 13 Boards: ein Companion, den du im Browser öffnest, gleichzeitig mit Bluetooth. Die neue Seite <a href="#/companion-web-test">Companion mit Webseite</a> sagt, welche Apps sich verbinden können, was dich erwartet, was du testen kannst und wie du es meldest. Mit der Demo probierst du die Seite im Browser aus, ohne Funkgerät.</>,
        ],
      },
      {
        version: 'Companion-Vorlage: zwei Textregeln',
        date: '2026-12-29',
        items: [
          <>Die Vorlage <strong>Spam auf den niederländischen Kanälen</strong> achtet jetzt auch auf den Text. Sie blendet Nachrichten aus, die mit zwei oder mehr Leerzeichen enden, das Merkmal der Kopien, die der Spam von echten Nachrichten macht, und Nachrichten ab 9 Bytes ohne einen normalen Buchstaben, eine Ziffer oder ein Satzzeichen, wie die zufälligen Zeichen.</>,
          <>In zwei Wochen Verkehr auf sechs niederländischen Kanälen wären 14 von 2.878 normalen Nachrichten ausgeblendet worden; ohne die beiden Textregeln 7. Eine Nachricht nur aus Emojis (drei oder mehr) oder ganz in einer anderen Schrift, etwa Kyrillisch, wird auch ausgeblendet: Lass die zweite Textregel weg, wenn du sie lesen willst.</>,
        ],
      },
      {
        version: 'Filtervorlage: erfundene Hops',
        date: '2026-12-28',
        items: [
          <>Neue Vorlage <strong>Spam: erfundene Hops</strong>. Sie füllt die Liste erfundener Hops (<code>filter forged</code>) mit den 52 Hashes des niederländischen Spam-Generators, neben den Persona-Namen, der Prüfung auf fehlerhafte Nachrichten, der Schleifenprüfung und den Limits für Anfragen und Direktnachrichten.</>,
          <>Sie ist die erste Vorlage, die nicht für jeden Repeater ist: STM32-Boards fehlt diese Regel, die Toolbox überspringt sie dort und meldet das. Sie braucht Firmware v1.19.0.1-dev. Die Hashes gehören echten Repeatern, also zuerst im Dry-run laufen lassen.</>,
        ],
      },
      {
        version: 'Filtervorlagen für Companions',
        date: '2026-12-28',
        items: [
          <>Neuer Abschnitt <strong>Für Companions</strong> bei Filtervorlagen, mit drei Vorlagen für den Empfangsfilter eines DMC-Companions: Spam auf den niederländischen Kanälen, nur die Persona-Namen, und ein vorsichtiger Anfang mit kaputten und späten Nachrichten. Sie blenden Nachrichten für dich aus und ändern nichts für andere.</>,
          <>Sieh dir die Befehle an, kopiere sie oder lade die Datei herunter. Die Webseite eines Companions, jetzt in der Testphase, kann diese Vorlagen selbst laden. Die erfundenen Hops brauchen Companion-Firmware mit <code>filter forged</code>; ältere Firmware antwortet darauf mit einem Fehler.</>,
        ],
      },
      {
        version: 'Filtervorlagen: neue Hop-Limits',
        date: '2026-12-27',
        items: [
          <>Drei Spam-Vorlagen haben neue Hop-Limits, neu gemessen am niederländischen Verkehr bis zum 26. Dezember 2026. <strong>Spam: belebter Stadt-Repeater</strong>: Direktnachrichten von 20 auf 24 Hops, Empfangsbestätigungen von 24 auf 32. <strong>Spam: hoher Standort</strong>: Antworten von 20 auf 24. <strong>Spam: Einstiegsgebiet</strong>: Antworten von 24 auf 20.</>,
          <>Im Test stoppt die Stadtvorlage jetzt weniger gewöhnliche Floods: 2.396 statt 2.567 von 97.825. Die anderen beiden ändern sich kaum. Die übrigen vier Spam-Vorlagen bleiben gleich. Wenn du eine der drei nutzt, importiere sie erneut.</>,
        ],
      },
      {
        version: 'CLI-Referenz: Anmeldung auf der Update-Seite',
        date: '2026-12-27',
        items: [
          <>Die Beschreibungen von <code>start ota</code> und <code>start ota ap</code> erwähnen, dass die Update-Seite bei neueren DMC-Builds eine Anmeldung verlangt: Benutzer <code>admin</code> und das Admin-Passwort des Nodes.</>,
          <>Der Knopf <strong>OTA starten</strong> im USB-Setup zeigt die Antwort des Nodes, wenn dieser ablehnt, zum Beispiel weil kein Admin-Passwort gesetzt ist. Bisher hieß es auch dann, das Update sei gestartet.</>,
        ],
      },
      {
        version: 'Filter: Listen, die der Node nicht ganz senden konnte',
        date: '2026-12-27',
        items: [
          <>Eine Antwort eines Nodes hat höchstens 160 Bytes, eine lange Filterliste kann daher abgeschnitten ankommen. Das Filter-Panel hielt den empfangenen Teil für die ganze Liste, und beim Bearbeiten konnten Einträge, die es nie gesehen hatte, verloren gehen oder doppelt erscheinen. Jetzt zeigt es den gelesenen Teil, weist darauf hin und sperrt diese Liste; alles andere bleibt bearbeitbar. Ändere eine solche Liste mit Befehlen.</>,
          <>In der Tabelle pro Payload-Typ sind nur die Ratenlimits gesperrt, die nicht gelesen wurden.</>,
          <>Beim Import von geteilten Einstellungen, einem Backup oder einer Vorlage wird eine solche Liste übersprungen und genannt. Ein Export markiert sie, damit der Teil auf einem anderen Node nie als ganze Liste gilt.</>,
          <>Ein Import lässt auch die Einstellungen unverändert, die bestimmen, was eine übersprungene Liste bewirkt, etwa Filter ein/aus, Dry-run, das Whitelist-Limit und die Ausnahmen für Absenderregeln. Sonst könnte der Node mehr verwerfen als gewollt. Der Hinweis nennt sie.</>,
          <>Eine Absender- oder Textregel mit Komma, etwa <code>{'x{2,4}'}</code>, wird als eine Regel gelesen. Das Panel teilte sie bisher auf, und beim Speichern konnte eine andere Regel an ihre Stelle treten. Du kannst eine solche Regel jetzt auch im Panel hinzufügen und in einem Backup oder einer Vorlage behalten. Wer eine Regel ändert, sendet nur noch die Befehle für diese Regel.</>,
          <>Auch ein Kanalname mit Komma, etwa <code>#a,b</code>, wird jetzt als ein Name gelesen.</>,
          <>Hast du früher ein Backup von einem Node mit einem Komma in einer Regel oder einem Kanalnamen gemacht? Erstelle es neu: Im alten Backup stehen die einzelnen Teile statt deiner Regel oder deines Kanals.</>,
          <>Die Seite mit den Filter-Vorlagen zeigt, welche Listen eine Vorlage deines Funkgeräts nicht vollständig enthält.</>,
        ],
      },
      {
        version: 'MQTT-Nachrichten: erfundene Hops und Sendezeit-Sperre',
        date: '2026-12-26',
        items: [
          <>Das <code>filter</code>-Beispiel auf der MQTT-Seite enthält die neuen Zähler <code>forged</code> und <code>air_gate</code>, mit einer Erklärung und ihren SNMP-Nummern.</>,
        ],
      },
      {
        version: 'Filter: erfundene Hops',
        date: '2026-12-26',
        items: [
          <>Das Filter-Panel, der CLI-Generator und die Filter-Vorlagen können die Liste erfundener Hops füllen: Hashes einfügen oder mit einem Knopf die Liste für den niederländischen Spam-Generator (52 Hashes) hinzufügen. Die CLI-Referenz und die Filter-Anleitung erklären es.</>,
        ],
      },
      {
        version: 'Filter: Sendezeit pro Nachbar',
        date: '2026-12-26',
        items: [
          <>Das Filter-Panel zeigt die gemessene Sendezeit pro Nachbar und stellt die Sendezeit-Sperre und ihr Limit ein; auch der CLI-Generator, die CLI-Referenz, die Filter-Anleitung und die Filter-Vorlagen kennen sie. Sie werden nur von Firmware gelesen und an Firmware gesendet, die sie hat.</>,
        ],
      },
      {
        version: 'Firmware von Dritten: MeshCore FUOTA',
        date: '2026-12-19',
        items: [
          <>Neue Seite <strong>FUOTA-Firmware</strong> unter Firmware, vom Flasher als Firmware von Dritten verlinkt: Flashe MeshCore FUOTA von Marcel Verdult (Repeater-Firmware für nRF52840-Boards, die spätere Updates über LoRa erhält) per USB, mit Prüfung der SHA-256 des Downloads und des SoftDevice, oder lade die UF2-Datei herunter. Sie erklärt, dass es Alpha, Closed Source und keine DMC-Firmware ist, wie du einen Node nach dem Flashen einrichtest und wie du zurückwechselst. Fehler gehen an den Autor.</>,
          <>USB Setup meldet es, wenn ein Funkgerät MeshCore FUOTA ausführt.</>,
        ],
      },
      {
        version: 'Filter: Tageslimit, erste Hops, Schlüsselregeln und STM32-Boards',
        date: '2026-12-18',
        items: [
          <>Das Filter-Panel, der CLI-Generator und die Filtervorlagen kennen das Tageslimit der Whitelist, den Pfadabgleich mit den ersten Hops, Vollschlüssel-Regeln und die Login-Sweep- und Dead-Target-Prüfung. Sie werden nur von Firmware gelesen und an Firmware gesendet, die sie hat.</>,
          <>Auf einem STM32-Repeater sagt das Filter-Panel, welche Regeln das Board weglässt, statt daran zu scheitern, und ein Vorlagenimport nennt diese Befehle als nicht auf diesem Board.</>,
          <>Der <strong>Geofence-Generator</strong> kann die Repeater im Kreis nur mit den ersten Hops des Pfads vergleichen und nutzt alle 16 Pfad-Präfixe aktueller Firmware.</>,
          <>Das MQTT-Beispiel des <code>filter</code>-Topics zeigt die Schlüssel aus Observer-PR #148 (zusammengeführt am 19. Dezember 2026): die Blöcke für loop, Whitelist mit Tageslimit, unscoped, multipart, Advert-Zeit, erste Hops, Schlüsselregeln und Limits pro Fluss mit Login-Sweep und toten Zielen. Ältere Observer lassen sie weg.</>,
        ],
      },
      {
        version: 'Geofence-Generator',
        date: '2026-12-18',
        items: [
          <>Neuer <strong>Geofence-Generator</strong>: zeichne einen Kreis auf der Karte, sieh die bekannten Repeater darin und blockiere Verkehr über sie mit <code>filter path add</code>, mit dem kürzesten Präfix, das unter den bekannten Repeatern eindeutig ist (mindestens 4 Hex-Zeichen). Er warnt, wenn ein Präfix auch Repeater außerhalb des Kreises trifft und wenn der Kreis mehr enthält als die 8 Präfixe, die die Firmware hält. Lade das Ergebnis als Filtervorlage herunter oder importiere es auf ein Funkgerät, zuerst im Dry-run. Die Repeaterliste kommt von der öffentlichen MeshCore-Karte (Benelux, täglich aktualisiert), oder lade deine eigene CSV oder JSON hoch.</>,
        ],
      },
      {
        version: 'Filtervorlagen',
        date: '2026-12-18',
        items: [
          <>Neue Seite <strong>Filtervorlagen</strong>: fertige Filtereinstellungen mit einer Vorschau ihrer Befehle, einem Download und dem Import auf ein Funkgerät per USB (optional zuerst im Dry-run, nicht unterstützte Befehle übersprungen und private Kanalschlüssel angezeigt, bevor sie gesendet werden). Exportiere den Filter eines Funkgeräts als Vorlage oder lade deine eigene. Ein Leitfaden für Beitragende erklärt, wie man eine zum Repository hinzufügt.</>,
          <>Das Filter-Panel kennt die Hop-Limits ohne Scope, die Multipart- und Advert-Zeitprüfung und die Limits pro Fluss, die für die Firmware im Review sind. Es zeigt sie nur für Firmware, die sie nennt.</>,
        ],
      },
      {
        version: 'Schleifenprüfung und Kanal-Whitelist im Filter',
        date: '2026-12-18',
        items: [
          <>Das <strong>Paketfilter</strong>-Panel im USB-Setup hat einen Schalter für die Schleifenprüfung und eine Kanal-Whitelist (an/aus, bis zu 16 Kanäle, pro Eintrag nur Hash, ein privater Kanal über sein Hash-Byte). Beide werden vom Node gelesen und darauf geschrieben und kommen in einer geteilten Filterdatei mit. CLI-Wiki, Befehlshilfe, Filter-CLI-Seite und Filter-Leitfaden beschreiben <code>filter loop</code>, <code>filter whitelist</code> und die Gruppendaten, die <code>filter channel</code> jetzt auch verwirft.</>,
        ],
      },
      {
        version: 'Hilfe zu Regionen-Gating und Filter aktualisiert',
        date: '2026-12-12',
        items: [
          <>Das <strong>Regionen-Gating</strong>-Panel, die CLI Wiki und die Befehlshilfe zeigen die neuen Standardwerte von <code>dc.gate</code> (5 und 2) und sagen, wann du die Hysterese selbst setzen musst. Das Filter-Panel, die Seite Filter CLI und der Filter-Leitfaden erklären <code>\s</code>.</>,
        ],
      },
      {
        version: 'Firmware-Seiten: Hinweis auf agessaman',
        date: '2026-12-05',
        items: [
          <>Die Firmware-Beschreibungen von MQTT / Observer und Companion Observer und die MQTT-CLI-Seite nennen wieder, dass der DMC-Observer ein Fork der Observer-Firmware von agessaman ist, mit Link dorthin. Der Slot-Hinweis auf der MQTT-CLI-Seite sagt jetzt, dass mit PSRAM alle 6 Slots aktiv sein können.</>,
        ],
      },
      {
        version: 'Barrierefreiheit: Einstellungsknopf in der Kopfzeile',
        date: '2026-12-04',
        items: [
          <>Die Darstellungseinstellungen (Textgröße, Schriftart, Textabstand, Bewegung, Kontrast, unterstrichene Links) öffnest du jetzt mit einer <strong>Barrierefreiheits-Schaltfläche</strong> in der Kopfzeile, zwischen Design und Sprache, auf jeder Seite. Die Seite Barrierefreiheit beschreibt weiterhin, was die Toolbox für Tastatur- und Screenreader-Nutzer tut, und öffnet dieselben Einstellungen.</>,
        ],
      },
      {
        version: 'USB Setup: DMC-Funktionen vom 4. Dezember',
        date: '2026-12-04',
        items: [
          <>Neues <strong>Mesh-Uhr</strong>-Panel für <code>clock mesh</code>: ein/aus, Quorum (3-16), Fenster (10-3600 s) und Verfall einer Messung (10-1440 min), plus Live-Status (wartet oder gestellt, Quellen, letzter Sync und sein Schritt, Grund für Standby, Uhr des Nodes).</>,
          <>Neues <strong>Strom</strong>-Panel für <code>radio.rxps</code> (Stromsparen beim Empfang, aus oder 1-3, mit Anzeige des Höranteils) und <code>cpu.freq</code> (Standard, 80, 160 oder 240 MHz). Jede Einstellung erscheint nur, wenn der Node nicht <code>unsupported</code> antwortet.</>,
          <>Neues Panel <strong>Zweites Preset (radio2)</strong>: das Preset (Frequenz, Bandbreite, SF, CR), Periode, Fenster, Warten, TTL, Senden, was übergehen darf und die Richtung, plus Anzeige von <code>radio2 status</code> und <code>radio2 stats</code>. Das Einlesen verkraftet Antworten, die bei 160 Bytes abgeschnitten sind.</>,
          <>Neues <strong>Fleet-Jobs</strong>-Panel zum Anmelden eines Repeaters: Kanal, die zwei Schlüsselplätze, Tags, höchste Stufe, Ack-Streuung, ein/aus, Status und Zähler. Das geht sofort an den Node und ist nicht im Backup, da der Node Kanalgeheimnis und Schlüssel nie wieder anzeigt.</>,
          <>Paketfilter: <strong>private beobachtete Kanäle</strong> per Schlüssel (verdeckte Eingabe; der Schlüssel wird nie wieder angezeigt und landet nie in einem Backup oder einer geteilten Datei), <strong>Ausnahmen</strong> (<code>filter allow</code>), ein <strong>Mindest-SNR</strong> (<code>filter snr</code>, in Viertel-dB-Schritten), die Belegung des Advert-Caches, wie der Node sie meldet (<code>cache N/M</code>), und ein kurzer Hinweis zur Mustersyntax für Absender- und Textregeln.</>,
          <>Jedes Panel erscheint nur auf Firmware, die seinen Befehl beantwortet. Backups enthalten die Einstellungen von Mesh-Uhr, Strom und zweitem Preset. <Doc href={DOCS.cli}>CLI-Befehle</Doc> · <Doc href={DOCS.packetFilter}>Paketfilter-Referenz</Doc>.</>,
        ],
      },
      {
        version: 'Toolbox: Seite Fleet-Jobs',
        date: '2026-12-04',
        items: [
          <>Neue Seite <strong>Fleet-Jobs</strong> (Anleitungen): einen Admin-Schlüssel erzeugen oder laden, einen Job signieren, über einen USB-Companion senden und Acks prüfen, alles im Browser. Jobs sind Byte für Byte gleich mit denen von <code>dmc_fleet.py</code> aus der Firmware; Jobnummern laufen pro Schlüssel 1, 2, 3 und der Browser merkt sich die letzte. Der private Schlüssel wird nie hochgeladen oder gespeichert.</>,
        ],
      },
      {
        version: 'USB Setup: Batteriesperre',
        date: '2026-12-04',
        items: [
          <>Neues <strong>Batteriesperre</strong>-Panel für die Repeater-<code>bat.gate</code>: ein- oder ausschalten und Abschalt- und Fortsetzungsspannung (mV) setzen, plus Live-Status-Abfrage (leitet weiter oder gesperrt, Batteriespannung oder "keine Batteriemessung", Zeit in diesem Zustand, wie oft gesperrt wurde und wie viele Pakete zurückgehalten wurden). Nur auf DMC-Repeater-Firmware angezeigt, die <code>get bat.gate</code> mit on/off beantwortet.</>,
          <>Das Panel prüft, dass Fortsetzen über Abschalten liegt und im Bereich (2000-30000 mV) ist, und sendet die beiden Werte in der Reihenfolge, die die Firmware annimmt: zuerst Fortsetzen, wenn beide steigen, zuerst Abschalten, wenn beide sinken. Backups enthalten die Einstellung.</>,
        ],
      },
      {
        version: 'Toolbox: 13 weitere Sprachen',
        date: '2026-12-03',
        items: [
          <>Die Toolbox gibt es auch auf Französisch, Spanisch, Italienisch, Polnisch, Portugiesisch, Tschechisch, Schwedisch, Dänisch, Norwegisch, Finnisch, Ungarisch, Rumänisch und Griechisch, denselben Sprachen wie meshcore-info.eu. Sie sind maschinell übersetzt und stehen im Sprachmenü unter <strong>Maschinell übersetzt</strong>. Jede Seite zeigt einen kurzen Hinweis mit einem Link, um einen Fehler zu melden.</>,
          <>Was noch nicht übersetzt ist, erscheint auf Englisch, ebenso dieser Changelog.</>,
        ],
      },
      {
        version: 'Barrierefreiheit: Anzeigeeinstellungen',
        date: '2026-12-03',
        items: [
          <>Neue Seite <strong>Barrierefreiheit</strong> (Fußzeile, „Diese Seite“): Textgröße bis 150 %, eine Schriftwahl (IBM Plex Sans, OpenDyslexic oder Atkinson Hyperlegible Next), weiterer Textabstand, weniger Bewegung, mehr Kontrast und immer unterstrichene Links. Die Auswahl wirkt sofort und bleibt in diesem Browser gespeichert.</>,
          <>Für alle: Text folgt der Schriftgröße des Browsers, weniger Bewegung und mehr Kontrast folgen dem Betriebssystem, und der Header wechselt bei größerem Text früher zur Menü-Schaltfläche.</>,
        ],
      },
      {
        version: 'Kanal-Browser: kompakte Karten, lokal zuerst',
        date: '2026-12-03',
        items: [
          <>Karten zeigen höchstens sechs Scopes, niederländische zuerst, mit einem <strong>+N</strong>-Chip, der die Details öffnet, und eine Reichweitenzeile mit der Zahl der Länder und Scopes. Der Schlüssel steht jetzt in den Details. Ein weltweiter Kanal mit über tausend Scopes macht seine Karte nicht mehr Tausende Pixel hoch.</>,
          <>Listenzeilen bleiben einzeilig mit einer anklickbaren Scope-Zahl; Sortieren nach Scopes sortiert nach dieser Zahl. Die Details gruppieren die Scopes nach Land, NL zuerst, mit einem Filterfeld.</>,
          <>Die Standardreihenfolge ist <strong>lokal zuerst</strong>: rein niederländische Kanäle, dann überwiegend niederländische, weltweite mit NL und der Rest. Ein Sortiermenü bietet außerdem zuletzt aktiv, meiste Nachrichten, größte Reichweite und Name.</>,
          <>Die Quellenzeile steht jetzt im Untertitel der Seite; die Kennzahlen sind immer sichtbar, und die Top-10-Listen klappen unter Highlights ein.</>,
        ],
      },
      {
        version: 'CLI Wiki & Flasher: MeshCore 1.19.0',
        date: '2026-12-03',
        items: [
          <><strong>CLI Wiki</strong>, offizielle MeshCore-Ansicht: die in v1.19.0 neuen Befehle, mit einem <strong>v1.19.0</strong>-Badge: <code>advert.loc</code> und die <code>gps fix</code>-Befehle auf jeder Server-Rolle, die GPS-Befehle des Companions, <code>adc.multiplier</code>, <code>ble.name</code>, <code>buzzer</code> und die <code>ui.*</code>-Anzeigeeinstellungen, <code>get</code> / <code>set ro.password</code> für Repeater und Sensoren sowie die <code>gps guard</code>-Befehle der Builds, die sie haben. Die DMC- und Meshcomod-Ansichten sind unverändert.</>,
          <><strong>Flasher</strong>: das offizielle v1.19.0 wird angeboten. Die empfohlene Version bleibt 1.18.0, bis DMC ein stabiles 1.19.0.x veröffentlicht.</>,
        ],
      },
      {
        version: 'Flasher: Stable oder Dev',
        date: '2026-12-02',
        items: [
          <>Die rollenden <strong>Dev-Builds</strong> sind wieder aufgeführt. Jede Version in den Auswahllisten sagt, was sie ist, z. B. <strong>1.18.0.1 (stable)</strong> und <strong>1.18.0.1-dev (dev)</strong>, und eine Gruppe öffnet auf dem stabilen Release statt auf dem Dev-Build derselben Version.</>,
          <>Die Firmware-Listen werden nach jedem DMC-Firmware-Release aktualisiert, nicht nur einmal am Tag.</>,
        ],
      },
      {
        version: 'MQTT & Startseite: DutchMeshCore-Ziele',
        date: '2026-12-02',
        items: [
          <>Die Seiten <strong>MQTT-Bridge</strong> und <strong>MQTT-Einrichtung</strong> beschreiben nur die DutchMeshCore-Collectors (<code>dutchmeshcore-1</code>, <code>dutchmeshcore-2</code>) und <code>meshcore-analyzer-eu</code>. Die Preset-Auswahl listet jedes Firmware-Preset unter seinem Firmware-Namen, und die Anmeldefelder folgen dem, was die Firmware für das gewählte Preset braucht.</>,
          <>Die Beschreibungen im CLI Wiki nennen keine anderen Broker mehr; die Befehle sind unverändert.</>,
          <>Startseite: die Liste MeshCore Analyzers zeigt nur Analyzer, die DutchMeshCore-Daten bekommen (Cornmeister.nl, MC-Radar, MC Spam Detector und MeshCore Analyzer EU). MeshRank steht jetzt auf der Seite der verbundenen Projekte.</>,
        ],
      },
      {
        version: 'Toolbox: DutchMeshCore-Farben',
        date: '2026-12-02',
        items: [
          <>Die Toolbox trägt jetzt die DutchMeshCore-Farben im dunklen und hellen Modus: Markenblau für Links, Schaltflächen und Fokus, Markenrot nur im Logo. meshcore-info.eu behält sein eigenes Aussehen.</>,
          <>Warnungen sind bernsteinfarben; Rot bleibt für das, was verloren gehen oder kaputtgehen kann (ein Gerät löschen, seine Identität ersetzen, ein privater Schlüssel), und für Fehler. Text und Badges erreichen WCAG-AA-Kontrast in beiden Modi.</>,
        ],
      },
      {
        version: 'Toolbox: neues Design und leichter zu finden',
        date: '2026-12-01',
        items: [
          <>Neues Design, gemeinsam mit meshcore-info.eu: ein Header mit Menüs, dunkler und heller Modus und eine Fußzeile.</>,
          <>Jede Seite beginnt gleich: der Bereich, der Titel und eine Zeile dazu, was die Seite tut. Die Titel entsprechen dem Menü.</>,
          <>Die Startseite zeigt jedes Tool als Karte, nach Aufgabe. Mit / oder Strg+K suchst du Seiten, Abschnitte und CLI-Befehle.</>,
          <>Lange Seiten haben an jedem Abschnitt einen „#“-Link und eine Liste „Auf dieser Seite“. Ein Link wie <code>#/filter-guide#dry-run</code> öffnet direkt diesen Abschnitt.</>,
          <>Das CLI-Wiki, der Changelog-Tab und die Filter des Kanal-Browsers stehen in der Adresse, damit du eine Ansicht teilen kannst.</>,
          <>Jeder Befehlsblock hat eine Kopieren-Schaltfläche.</>,
          <>Seiten sagen, wann ihre Angaben zuletzt geprüft wurden. Der Flasher zeigt das Datum der Firmware-Listen, und der Kanal-Browser meldet es, wenn er Beispieldaten zeigt.</>,
        ],
      },
      {
        version: 'Filter: Kanäle nur per Hash & Erkennung am Schlüssel',
        date: '2026-12-01',
        items: [
          <><strong>Fix:</strong> ein mit <code>filter channel add hash</code> blockierter Kanal wurde als Kanal mit einem Namen wie <code>#bot (23 hash)</code> gelesen, beim Anwenden, Teilen oder Wiederherstellen ging der Modus verloren. Auch der letzte Kanal einer langen, abgeschnittenen Liste wurde falsch gelesen. Dateien mit dem falschen Namen werden beim Laden repariert.</>,
          <><strong>Filter-CLI, Filter-Anleitung und USB Setup</strong>: jeder blockierte Kanal hat einen Schalter <strong>Nur Hash</strong>, auch im Generator. Auf älterer Firmware würde der Befehl einen Kanal namens <code>hash</code> blockieren; bei verbundenem Knoten erscheint der Schalter daher nur, wenn der Knoten ihn unterstützt, und der Generator warnt davor.</>,
          <>Kanalnamen mit mehr als 31 Bytes werden abgelehnt, wie in der Firmware. Beim Wiederherstellen eines Backups werden die Filtereinstellungen jetzt geprüft.</>,
          <><strong>CLI Wiki und Filter-Anleitung</strong>: aktualisiert für die Dev-Builds vom 1. Dezember (Erkennung am Schlüssel, <code>filter channel add hash</code>, Reihenfolge des Ratenlimits, Malformed-Prüfung). <code>filter age</code> ist nun in beide Richtungen beschrieben.</>,
          <><strong>USB Setup</strong>: der Hilfetext des Filter-Panels beschrieb Optionen, die es nicht gibt; neu geschrieben.</>,
        ],
      },
      {
        version: 'Flasher & CLI Wiki: Companion Observer',
        date: '2026-11-23',
        items: [
          <><strong>Flasher</strong>: neue Gruppe <strong>DutchMeshCore Companion Observer Firmware</strong> für die <code>dmc-companion-observer-*</code>-Releases, mit App-Update und vollständigem Flash pro Board. Die Companion-Filter-Gruppe übernimmt diese Releases nicht mehr.</>,
          <><strong>CLI Wiki</strong>: neue Variante <strong>DutchMeshCore – Companion Observer</strong>: die Companion-CLI, die MQTT- und WLAN-Einstellungen des Observers und der Empfangsfilter, ohne die OTA-, SNMP-, Melde- und Nachbarbefehle, die er nicht hat.</>,
          <><strong>CLI Wiki</strong>: die neuen Observer-Befehle ergänzt: <code>mqtt.selfheal</code>, <code>mqtt.breaker.interval</code>, <code>get mqtt.stacks</code>, <code>get crash</code> / <code>clear crash</code>, <code>mqtt.neighbors auto</code> und <code>mqttN.neighbors</code> pro Slot, dazu <code>wifi.txpower</code> und <code>mqttN.iata</code> pro Slot.</>,
          <><strong>USB Setup</strong>: ein Kästchen <strong>WiFi IPv6</strong> bei den WLAN-Einstellungen, nur sichtbar, wenn der Observer auf <code>get wifi.ipv6</code> antwortet; Backups enthalten die Einstellung. Das CLI Wiki listet <code>wifi.ipv6</code>.</>,
          <><strong>USB Setup</strong>: die Liste der Broker-Presets enthält jetzt alle <strong>42</strong> Presets der Firmware (neu: <code>sacmesh</code>, <code>upstatemesh</code>, <code>comchan</code> und <code>virginiamesh</code>).</>,
        ],
      },
      {
        version: 'Flasher: Reset nach dem Flashen',
        date: '2026-10-22',
        items: [
          <><strong>Flasher</strong>: ESP32-Boards starten nach dem Flashen jetzt die neue Firmware, statt im Bootloader zu bleiben, bis du Reset drückst. Ein fehlgeschlagener Flash zeigt jetzt die Fehlerseite (vorher stand dort fertig) und gibt den seriellen Port frei, sodass Erneut versuchen funktioniert.</>,
        ],
      },
      {
        version: 'USB Setup & CLI Wiki: dc.gate echter TX-Duty',
        date: '2026-10-19',
        items: [
          <><strong>Regionen-Gating</strong>-Panel, CLI Wiki und Befehlshilfe beschreiben die <code>dc.gate</code>-Schwelle jetzt als echten TX-Duty-Cycle (Standard 35) statt als Anteil des Duty-Cycle-Budgets (Standard 70). Der Live-Status zeigt <code>duty</code>, und das Panel fällt auf Standard 35 zurück.</>,
        ],
      },
      {
        version: 'CLI Wiki & Filter: v1.18-Companion und Meshcomod',
        date: '2026-10-16',
        items: [
          <><strong>CLI Wiki</strong>: seit v1.18 hat der Companion eine kleine eigene CLI (Befehlszeile der App, USB-seriell, Remote-CLI). Die Companion-Ansicht zeigt nur noch, was er beantwortet, und ergänzt <code>set pin</code>, <code>get</code> / <code>set tz.offset</code> sowie die WiFi-Befehle der WiFi-Builds (<code>wifi.enabled</code>, <code>wifi.clear</code>, <code>get wifi.ip</code>). Ebenfalls neu: <code>get</code> / <code>set cad</code>.</>,
          <>FEM-Verstärkung (<code>radio.fem.rxgain</code> / <code>txgain</code>) und Lüftersteuerung sind in v1.18 upstream Board-Befehle und erscheinen daher bei jeder Rolle, mit den Boards. Befehle, die nur in DMC-Dev-Builds stecken, tragen ein <strong>v1.18-dev</strong>-Abzeichen. Hinweise ergänzt zu <code>set repeat on</code> auf Room-Servern, <code>set af</code> (0-9), <code>agc.reset.interval</code> (Sekunden) und dem Standard von <code>loop.detect</code>; <code>region load</code> ist jetzt als mehrzeiliger Import beschrieben.</>,
          <>Neue CLI-Wiki-Variante <strong>Meshcomod (EV Fork) – Companion</strong>: die Companion-CLI, der Empfangsfilter, SNMP, sofort wirksame WiFi-Einstellungen und <code>ota check</code> / <code>ota update</code> / <code>ota url</code> für den Befehlskontakt.</>,
          <>CLI-Wiki-Varianten verlinken jetzt ihre eigene Dokumentation: den Meshcomod-Empfangsfilter, die <strong>SNMP-OID-Tabelle</strong> (der Baum des DMC-Observers plus Companion-Werte unter <code>.9</code> und Zähler des Empfangsfilters unter <code>.10</code>), OTA und das Changelog des Forks sowie die CLI- und SNMP-Referenz des DMC-Observers.</>,
          <><strong>Filter-CLI-Generator</strong>: neues Ziel <strong>Meshcomod-Companion</strong>, das nur die Befehle des Companion-Empfangsfilters erzeugt. USB Setup und der Filter-Leitfaden erkennen dessen Statuszeile (<code>Filter on: Hidden [...]</code>) und bieten nur dessen Einstellungen an; der Leitfaden hat einen neuen Companion-Abschnitt zu ausgeblendeten und verworfenen Nachrichten.</>,
          <><strong>USB Setup</strong>: auf Room-Servern ab v1.18 lässt sich das Weiterleiten-Kästchen nur noch ausschalten, weil die Firmware <code>set repeat on</code> ablehnt.</>,
          <><strong>USB Setup</strong> verbindet sich jetzt auch mit einem v1.18-<strong>Companion</strong> über dessen serielle Konsole (die offizielle Firmware im CLI Rescue, Meshcomod auf ESP32 jederzeit): Name, Funk und die erweiterten Funkeinstellungen, die er beantwortet, dazu der Empfangsfilter bei Meshcomod. Bereiche, die ein Companion nicht hat, werden ausgeblendet.</>,
          <><strong>Flasher</strong>: Die nRF52-Builds von Meshcomod (Seeed Wio Tracker L1, BLE- und USB-Companion) werden jetzt aufgeführt. Vorher wurden nur die ESP32-Builds erkannt.</>,
        ],
      },
      {
        version: 'Filter, CLI & Flasher: aktuelle DMC-Dev-Firmware',
        date: '2026-10-15',
        items: [
          <>Das USB-Setup und der <strong>Filter-CLI-Generator</strong> unterstützen nun die neuen Paketfilter-Einstellungen: Dry-run, die weiche Grenze pro Typ, das Advert-Fenster, das maximale Nachrichtenalter, blockierte Pfad-Präfixe, Absender-/Textregeln und die Beobachtungsliste. Jede Einstellung wird vom Gerät gelesen und nur angezeigt, wenn die angeschlossene Firmware sie kennt, sodass v1.17.1-Builds weiter funktionieren. Ältere Freigabedateien lassen sich weiterhin importieren.</>,
          <><strong>Fix:</strong> auf Firmware mit weicher Grenze las das USB-Setup jedes Ratenlimit als Standardwert zurück (die Antwort bekam eine dritte Spalte), und Speichern löschte eine eingestellte weiche Grenze.</>,
          <><strong>Regionen-Gating</strong>-Panel: der Hilfetext beschrieb <code>dc.gate</code> fälschlich als nachbarzahlbasiert; er erklärt nun das Duty-Cycle-Budget-Modell in NL / EN / DE. Das Panel erscheint nun auf jeder DMC-Firmware, die <code>get dc.gate</code> mit on/off beantwortet, und nicht mehr auf Firmware, die <code>??: dc.gate</code> antwortet.</>,
          <><strong>CLI Wiki</strong>: die neuen Filterbefehle ergänzt, dazu <code>set dutycycle auto</code>, <code>stop ota</code>, <code>start ota ap</code>, <code>ota branch</code> prod/beta, <code>get link.status</code> / <code>link.diag</code> / <code>link.dns</code>, <code>mqtt.advert.verify</code>, Lüftersteuerung, <code>power</code> und <code>gps diag</code>, und die <code>dc.gate</code>-Beschreibungen korrigiert.</>,
          <>MQTT-Broker-Presets auf alle <strong>38</strong> aktualisiert (ergänzt <code>ntxmesh</code>, <code>bsmesh</code>, <code>marwoj</code>).</>,
          <><strong>Flasher</strong>: die rollierenden Builds <code>dmc-repeater-dev</code> und <code>dmc-repeater-packetlog-dev</code> stehen nun mit der Version aus dem Dateinamen in der Liste (jetzt <strong>1.18.0-dev</strong>) statt nur "dev".</>,
        ],
      },
      {
        version: 'USB-Setup: Regionen & Regionen-Gating',
        date: '2026-08-24',
        items: [
          <>Neues <strong>Regionen</strong>-Panel im USB-Setup: den Regionenbaum des Repeaters bearbeiten (Regionen hinzufügen / umbenennen / entfernen, Flooding erlauben / verweigern und den <strong>Heimat</strong>- und <strong>Standard</strong>-Scope wählen), Zero-Hop-<strong>Nachbarn</strong> ermitteln (<code>discover.neighbors</code> / <code>discover.scopes</code>) und die Konfiguration als JSON teilen oder importieren, abgestimmt auf config.meshcore.io. Regionen sind eine Basis-Repeater-Funktion (v1.10+), angezeigt für jedes regionsfähige Gerät.</>,
          <>Separates <strong>Regionen-Gating</strong>-Panel für <strong>Duty-Cycle-Regionen-Gating</strong> (<code>dc.gate</code> ein/aus, Schwelle und Hysterese, plus Live-Status-Abfrage), nur auf DMC-MQTT-observer-Firmware angezeigt, die <code>get dc.gate</code> unterstützt.</>,
          <>Beim Speichern wird der Baum mit einzelnen Befehlen <code>region put</code> / <code>remove</code> / <code>allowf</code> / <code>denyf</code> auf das Gerät angewendet, und <strong>Import / Export</strong> überträgt die gesamte Regionenkonfiguration.</>,
          <>Die neuen Regionen- und <code>dc.gate</code>-CLI-Befehle dokumentiert (und <code>af</code> zu "airtime factor" korrigiert) in der CLI-Referenz, in NL / EN / DE.</>,
        ],
      },
      {
        version: 'UI-Auffrischung: Navbar, Deutsch & Schriften',
        date: '2026-08-19',
        items: [
          <>Die <strong>Navbar</strong> in fünf gruppierte Menüs (Tools / Konfigurieren / Info) mit einzelnen Auswahlen für <strong>Thema</strong> und <strong>Sprache</strong> neu aufgebaut, sodass sie bei längeren Labels nicht mehr umbricht; das aktive Menü wird nun hervorgehoben.</>,
          <>Eine vollständige <strong>deutsche (Deutsch)</strong> Übersetzung der App hinzugefügt, wählbar über die neue dreisprachige Auswahl (NL / EN / DE).</>,
          <>Neue Typografie: <strong>Aldrich</strong>-Überschriften, <strong>IBM Plex Sans</strong>-Text und <strong>IBM Plex Mono</strong>-Code.</>,
          <><strong>Erste Schritte</strong> behandelt nun den <strong>DMC Room Server MQTT</strong>-Build und den WiFi-OTA-Ablauf (<code>ota check</code> / <code>ota update</code>), den das CLI Wiki für Repeater- und Room-Server-Builds anzeigt.</>,
          <>Neue Schnelllinks: <strong>Node-Einstellungen</strong> (settings.dutchmeshcore.nl) auf der Startseite und <strong>Triangulator</strong> im Tools-Menü. MCtoMQTT weist nun darauf hin, dass die PacketLog-Firmware benötigt wird.</>,
          <>Korrekturen: die PacketLog-Board-Anzahl korrigiert, die OTA-/Werksreset-Befehle im USB-Setup behoben (<code>start ota</code> / <code>erase</code>), MQTT-Slots 3-6 im CLI Wiki dokumentiert und veraltete Firmware-Links aktualisiert.</>,
        ],
      },
      {
        version: 'Flasher: PacketLog firmware group',
        date: '2026-08-19',
        items: [
          <>Die Gruppe <strong>DutchMeshCore-PacketLog-Firmware</strong> hinzugefügt – die DMC-Repeater-Builds mit seriellem Paket-Logging (88 Boards, v1.17.1) – neben den bestehenden repeater- und MQTT-Gruppen.</>,
          <>Alle Firmware-Maker-Gruppen <strong>starten jetzt eingeklappt</strong> für eine übersichtlichere Liste; klappe die gewünschte auf.</>,
        ],
      },
      {
        version: 'USB Setup: full firmware parity',
        date: '2026-08-12',
        items: [
          <>Den <strong>Paketfilter pro Broker</strong> pro Slot hinzugefügt (Alle / Keine plus ein Kontrollkästchen pro Pakettyp), passend zur Firmware. <Doc href={DOCS.brokerFilter}>Filter-Referenz</Doc>.</>,
          <>Das Broker-Preset-Dropdown auf alle <strong>35</strong> Presets aktualisiert (fügt <code>meshcore-analyzer-eu</code> und andere hinzu).</>,
          <>Bedienelemente für <strong>Nachbar-Veröffentlichung</strong> (aktivieren plus Intervall) und die <strong>Radio-Watchdog</strong>-Einstellung, nur auf Firmware angezeigt, die sie unterstützt. <Doc href={DOCS.neighbours}>Referenz Nachbar-Erkennung</Doc>.</>,
          <>Serielle <strong>bridge</strong> (RS232 / ESP-NOW), externe <strong>FEM-Verstärkung</strong> (RX/TX) und LR2021-Side-Detector-SFs, begrenzt auf das, was das angeschlossene Gerät meldet.</>,
          <><strong>Import / Export</strong> überträgt nun all das oben Genannte vollständig, sodass ein Backup die komplette observer-Konfiguration wiederherstellt.</>,
        ],
      },
      {
        version: 'Flasher: safer flashing',
        date: '2026-08-12',
        items: [
          <>Eine <strong>Backup-Erinnerung</strong> vor dem Flashen, die dazu anhält, zuerst die Gerätekonfiguration zu exportieren (mit einer Verknüpfung zum USB-Setup), da das Flashen MQTT-/observer-Einstellungen, Filter pro Slot, WiFi und Meldungen löschen kann.</>,
          <>Eine <strong>Warnung bei der ersten observer-Installation</strong>: observer-Firmware als reines App-Image zu installieren wird markiert, mit Hinweis auf das zusammengeführte "Full flash"-Image, damit die Partitionstabelle geschrieben wird. Funktioniert auch für hochgeladene observer-<code>.bin</code>-Dateien.</>,
          <>Die Formulierung ist firmware-neutral, sodass auch Nutzer der agessaman-observer-Firmware abgedeckt sind.</>,
        ],
      },
    ],
  },
}

/**
 * Newest first by date; the sort is stable, so same-day entries keep their order. Each entry gets an id
 * that does not depend on the language: the tab, the date and, for a second entry of the same day, its number
 * ("fw-2026-11-22-2"), so a link to one entry survives a change of language.
 */
function withIds(entries: Entry[], prefix: string) {
  const perDay = new Map<string, number>()
  return [...entries].sort((a, b) => b.date.localeCompare(a.date)).map(e => {
    const n = (perDay.get(e.date) ?? 0) + 1
    perDay.set(e.date, n)
    return { entry: e, id: `${prefix}-${e.date}${n > 1 ? `-${n}` : ''}` }
  })
}


/** A firmware entry is a dev one when its version says so: "v1.18.0 · dev", "v1.17.1-dev". */
const isDev = (e: Entry) => /\bdev\b/.test(e.version)

interface ChangeListProps {
  entries: Entry[]
  prefix: string
  channel?: ChannelFilter
  tocOpen: boolean
  onTocOpenChange: (open: boolean) => void
}

function ChangeList({ entries, prefix, channel = 'all', tocOpen, onTocOpenChange }: ChangeListProps) {
  // Ids come from the whole list before filtering, so an entry keeps its anchor in every branch view.
  const sorted = withIds(entries, prefix).filter(({ entry }) => channel === 'all' || isDev(entry) === (channel === 'dev'))
  return (
    <>
      <OnThisPage collapsible open={tocOpen} onOpenChange={onTocOpenChange} sections={sorted.map(({ entry: e, id }) => ({ id, title: `${e.version}${e.title ? ` · ${e.title}` : ''} · ${e.date}` }))} />
      {sorted.map(({ entry: e, id }) => (
        // version alone repeats (every dev entry is "v1.18.0 · dev"); duplicate keys made
        // React leave stale panels behind when the tab switched lists.
        <div className="panel" key={`${e.date}|${e.version}|${e.title ?? ''}`}>
          <SectionHeading id={id} className="panel-legend">
            {e.version}
            {e.title ? ` · ${e.title}` : ''}
            <span className="changelog-date"> · {e.date}</span>
          </SectionHeading>
          <ul className="changelog-list">
            {e.items.map((it, i) => <li key={i}>{it}</li>)}
          </ul>
        </div>
      ))}
    </>
  )
}

export default function ChangelogPage() {
  const { t, lang } = useLang()
  // The tab is in the URL (#/changelog?tab=toolbox), so a link opens the right list.
  const [tabParam, setTab] = useQueryParam('tab', 'firmware')
  const tab: 'firmware' | 'toolbox' = tabParam === 'toolbox' ? 'toolbox' : 'firmware'
  // The firmware channel is in the URL too (#/changelog?channel=dev), like on the flasher; the toolbox has none.
  const [channel, setChannel] = useChannelParam()
  // "On this page" stays open or closed across a channel or tab switch, though the list is rebuilt.
  const [tocOpen, setTocOpen] = useState(false)
  const c = content[lang as LangKey] ?? content.en

  return (
    <>
      <PageLayout className="changelog-page">
        <PageHead lead={t('lead_changelog')} />

        <div className="tabs" role="tablist">
          <button
            role="tab"
            aria-selected={tab === 'firmware'}
            onClick={() => setTab('firmware')}
          >
            {t('changelog_tab_firmware')}
          </button>
          <button
            role="tab"
            aria-selected={tab === 'toolbox'}
            onClick={() => setTab('toolbox')}
          >
            {t('changelog_tab_toolbox')}
          </button>
        </div>

        {tab === 'firmware' && (
          <div className="changelog-channel">
            <ChannelToggle value={channel} onChange={setChannel} />
          </div>
        )}

        {tab === 'firmware'
          ? <ChangeList key={`fw-${channel}`} prefix="fw" entries={c.firmware} channel={channel} tocOpen={tocOpen} onTocOpenChange={setTocOpen} />
          : <ChangeList key="tb" prefix="tb" entries={c.toolbox} tocOpen={tocOpen} onTocOpenChange={setTocOpen} />}
      </PageLayout>
    </>
  )
}
