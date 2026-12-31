// A made-up observer that lives in this browser tab, for the demo of the settings page of the DMC observer firmware.
// index.html next to it is the page as the firmware ships it (see scripts/update-observer-demo.js); this file stands in
// for the node behind it: every /api/ request of the page is answered here. Nothing is sent anywhere, and the node, its
// neighbours and its networks are invented.
//   index.html          a node that is already on your network: log in with any password
//   index.html?setup    a new node that opens its own hotspot, with the setup in four steps
// The answers follow scripts/webconfig_mock_server.py and the CLI in Dutch-MeshCore/MeshCore, branch dmc-observer-dev.
'use strict'
;(() => {
  const FIRMWARE = 'v1.19.0.1-dev-dutchmeshcore.nl-observer-mqtt-73e9ec0', BUILD_DATE = '27 Dec 2026', BOARD = 'Heltec V4.3 OLED'
  const KEY = '5e3a91c07bd4f2688c1f0e9ad5b3647219cfe8a04d72b6153fa8c90e7d41b26a'
  const MASK = '********'
  const SLOTS = 6, MAX_CMDS = 24, MAX_CMD = 159

  const PRESETS = [
    ...['analyzer-us', 'analyzer-eu', 'nz-analyzer', 'meshmapper', ['meshrank', 'token'], 'waev', 'meshomatic', 'cascadiamesh',
      'tennmesh', 'nashmesh', 'ctmesh', 'chimesh', 'meshat.se', 'eastidahomesh', 'coloradomesh', 'dutchmeshcore-1',
      'dutchmeshcore-2', 'meshcore-analyzer-eu', 'meshcore-ca-1', 'meshcore-ca-2', 'meshcore-fi', 'okimesh-1', 'okimesh-2',
      ['inwmesh', 'userpass'], 'bostonmesh', 'rflab', 'ipnt.uk', 'flmesh', 'corecomms', 'meshtexas', 'bsmesh', 'meshsonar'],
  ].map(preset => Array.isArray(preset) ? {name:preset[0], needs:preset[1]} : {name:preset, needs:'none'})

  const NETWORKS = [
    {ssid:'Thuisnet', rssi:-52, enc:true}, {ssid:'Thuisnet-gast', rssi:-53, enc:true},
    {ssid:'Buren 2.4', rssi:-74, enc:true}, {ssid:'Koffiebar', rssi:-82, enc:false},
  ]

  // Name, position from the node in millionths of a degree (null: not in the advert), SNR in dB, heard (seconds ago).
  const NEIGHBOURS = [
    ['Heuvel', [31000, 12000], 9.5, 40], ['Watertoren Oost', [-22000, 88000], 5.25, 310], ['Kerktoren', [-52000, -61000], -1.5, 95],
    ['Dak Bibliotheek', [9000, -14000], 12.75, 12], ['Silo Noord', [118000, 31000], -7.25, 1420], ['Flat Westzijde', [15000, -96000], 1, 660],
    ['Sluis', [-91000, 24000], -10.5, 5400], ['Repeater zolder', null, 4, 1800], ['Brug', [-41000, 7000], 6.5, 205],
  ]

  // ── The node and its settings ─────────────────────────────────────────────────────────────────
  const newSlot = preset => ({preset, server:'', port:0, username:'', password:'', token:'', topic:'', audience:'', filter:'all', iata:'', neighbors:'auto', freqerror:'auto'})
  function factory() {
    return {
      radio: {
        freq:869.618, bw:62.5, sf:8, cr:5, tx:22, af:1, rxdelay:0, txdelay:0.5, cad:false, rxgain:true, fem_rxgain:true, fem_txgain:false,
        repeat:true, flood_max:64, flood_max_advert:8, flood_max_unscoped:64, loop_detect:'off', name:'MQTT Observer', lat:0, lon:0,
        advert_interval:0, flood_advert_interval:12, ro_password:'',
      },
      wifi: {ssid:'', pwd:'', powersave:'none', ipv6:true, txpower:0, txpower_applied:11},
      mqtt: {
        origin:'', iata:'', status:true, packets:true, raw:false, tx:'advert', rx:true, advert_verify:false, interval:5,
        timezone:'Europe/Amsterdam', timezone_offset:1, ntp:'pool.ntp.org', owner:'', email:'', snmp:false, snmp_community:'public',
        neighbors:'auto', neighbors_interval:24,
        slots:['dutchmeshcore-1', 'dutchmeshcore-2', 'meshcore-analyzer-eu', 'none', 'none', 'none'].map(newSlot),
      },
      // Settings that only the command line reaches.
      other: {
        'radio.watchdog':0, 'int.thresh':0, 'agc.reset.interval':0, 'direct.txdelay':0.2, 'multi.acks':1, 'allow.read.only':'off',
        'path.hash.mode':0, 'owner.info':'', 'guest.password':'', 'adc.multiplier':'1.000', 'webconfig.autostart':'off', 'mqtt.selfheal':'off',
        alert:'off', 'alert.psk':'', 'alert.hashtag':'', 'alert.region':'', 'alert.interval':60, 'alert.mqtt':240, 'alert.wifi':30,
        'bridge.enabled':'on', 'bridge.source':'logRx', 'bridge.baud':115200, 'bridge.delay':500, 'bridge.channel':1, 'bridge.secret':'',
        'dc.gate':'off', 'dc.gate.thresh':35, 'dc.gate.hyst':5,
      },
    }
  }
  function configured() {
    const node = factory()
    Object.assign(node.radio, {sf:7, name:'Demo Observer', lat:52.0907, lon:5.1214, advert_interval:120, loop_detect:'moderate'})
    Object.assign(node.wifi, {ssid:'Thuisnet', pwd:'set'})
    Object.assign(node.mqtt, {origin:'Demo Observer', iata:'AMS'})
    return node
  }

  // The settings outlast a restart, as on a real node: window.name lasts as long as the tab. The demo runs in a sandbox
  // without storage. No password or token is kept, only that there is one.
  const NAME = 'dmc-observer-demo' + location.search + ':'
  const wantsSetup = new URLSearchParams(location.search).has('setup')
  let state = {setup:wantsSetup, cfg:wantsSetup ? factory() : configured()}
  try { if (window.name.startsWith(NAME)) state = JSON.parse(window.name.slice(NAME.length)) } catch { /* start again */ }
  const cfg = state.cfg
  const keep = () => { window.name = NAME + JSON.stringify(state) }

  const isSecret = key => /^(wifi\.pwd|ro\.password|guest\.password|snmp\.community|alert\.psk|bridge\.secret|mqtt[1-6]\.(password|token))$/.test(key)
  const started = Date.now(), before = state.setup ? 0 : 186000 // the node ran for two days when the page opens
  const uptime = () => before + Math.floor((Date.now() - started) / 1000)
  const passwordNeeded = state.setup && !cfg.wifi.ssid
  let loggedIn = false, passwordSet = false, down = false, rebooting = false, erased = false

  // Restart: the node is away for a moment, and starts with the settings it has. After the setup, or on another
  // network, the page of a real node is gone; the demo then opens it again as that node shows it on your network.
  function reboot(openAgain) {
    if (rebooting) return
    rebooting = true
    if (erased) state = {setup:true, cfg:factory()}
    else if (cfg.wifi.ssid) state.setup = false
    keep()
    setTimeout(() => { down = true }, 1200)
    if (openAgain) setTimeout(() => location.reload(), 9000)
    else setTimeout(() => { down = false; loggedIn = false }, 12000)
  }

  // ── Changing a setting ────────────────────────────────────────────────────────────────────────
  const onOff = (part, name) => ({part, name, kind:'on'}), number = (part, name, min, max) => ({part, name, kind:'number', min, max})
  const text = (part, name, max) => ({part, name, kind:'text', max}), choice = (part, name, ...words) => ({part, name, kind:'choice', words})
  const SETTINGS = {
    name:text('radio', 'name', 31), lat:number('radio', 'lat', -90, 90), lon:number('radio', 'lon', -180, 180),
    tx:number('radio', 'tx', -9, 30), af:number('radio', 'af', 0, 99), rxdelay:number('radio', 'rxdelay', 0, 20),
    txdelay:number('radio', 'txdelay', 0, 2), cad:onOff('radio', 'cad'), 'radio.rxgain':onOff('radio', 'rxgain'),
    'radio.fem.rxgain':onOff('radio', 'fem_rxgain'), repeat:onOff('radio', 'repeat'),
    freq:number('radio', 'freq', 150, 2500), 'flood.max':number('radio', 'flood_max', 0, 64),
    'flood.max.advert':number('radio', 'flood_max_advert', 0, 64), 'flood.max.unscoped':number('radio', 'flood_max_unscoped', 0, 64),
    'loop.detect':choice('radio', 'loop_detect', 'off', 'minimal', 'moderate', 'strict'),
    'advert.interval':number('radio', 'advert_interval', 0, 240), 'flood.advert.interval':number('radio', 'flood_advert_interval', 0, 168),
    'ro.password':text('radio', 'ro_password', 15),
    'wifi.ssid':text('wifi', 'ssid', 31), 'wifi.pwd':text('wifi', 'pwd', 63), 'wifi.ipv6':onOff('wifi', 'ipv6'),
    'wifi.powersave':choice('wifi', 'powersave', 'none', 'min', 'max'),
    'mqtt.origin':text('mqtt', 'origin', 31), 'mqtt.iata':text('mqtt', 'iata', 3), 'mqtt.status':onOff('mqtt', 'status'),
    'mqtt.packets':onOff('mqtt', 'packets'), 'mqtt.raw':onOff('mqtt', 'raw'), 'mqtt.rx':onOff('mqtt', 'rx'),
    'mqtt.tx':choice('mqtt', 'tx', 'off', 'on', 'advert'), 'mqtt.advert.verify':onOff('mqtt', 'advert_verify'),
    'mqtt.interval':number('mqtt', 'interval', 1, 60), 'mqtt.neighbors':choice('mqtt', 'neighbors', 'auto', 'on', 'off'),
    'mqtt.neighbors.interval':number('mqtt', 'neighbors_interval', 12, 336), 'mqtt.owner':text('mqtt', 'owner', 64),
    'mqtt.email':text('mqtt', 'email', 63), 'mqtt.ntp':text('mqtt', 'ntp', 63), timezone:text('mqtt', 'timezone', 31),
    'timezone.offset':number('mqtt', 'timezone_offset', -12, 14), snmp:onOff('mqtt', 'snmp'), 'snmp.community':text('mqtt', 'snmp_community', 23),
  }
  const SLOT_LENGTH = {server:63, username:31, password:63, token:47, topic:95, audience:63}
  const PACKETS = {req:0, response:1, txt_msg:2, ack:3, advert:4, grp_txt:5, grp_data:6, anon_req:7, path:8, trace:9, multipart:10, control:11, raw_custom:15}
  const isKey = value => /^[0-9a-f]{64}$/i.test(value)
  const isIata = value => /^[a-z0-9]{3}$/i.test(value)
  const IATA_ERROR = 'Error: IATA code must be exactly 3 letters/digits (e.g. DEN)'
  const secret = value => value ? 'set' : ''

  // The packet types as the node stores them: all, none or numbers. null: not valid.
  function packetTypes(value) {
    value = value.trim()
    if (value === '' || value === 'all') return 'all'
    if (value === 'none') return 'none'
    const types = value.split(',').map(word => word.trim()).map(word => /^\d+$/.test(word) ? Number(word) : PACKETS[word] ?? 99)
    if (types.some(type => type > 15)) return null
    const sorted = [...new Set(types)].sort((a, b) => a - b)
    return sorted.length === 16 ? 'all' : sorted.join(',')
  }

  function setSlot(number, field, value) {
    const slot = cfg.mqtt.slots[number - 1], is = `OK - slot ${number}`
    if (value.length > (SLOT_LENGTH[field] ?? 200)) return `Error: ${field} too long (max ${SLOT_LENGTH[field]} chars)`
    if (field === 'preset') {
      if (!['none', 'custom'].includes(value) && !PRESETS.some(preset => preset.name === value)) return 'Error: unknown preset (see get mqtt.presets)'
      slot.preset = value
    } else if (field === 'port') {
      if (!/^\d+$/.test(value) || value < 1 || value > 65535) return 'Error: port must be between 1 and 65535'
      slot.port = Number(value)
    } else if (field === 'iata') {
      if (value && !isIata(value)) return IATA_ERROR
      slot.iata = value.toUpperCase()
      return value ? `${is} IATA: ${slot.iata}` : `${is} IATA cleared (using mqtt.iata)`
    } else if (field === 'neighbors' || field === 'freqerror') {
      if (!['auto', 'on', 'off'].includes(value)) return 'Error: use auto, on, or off'
      slot[field] = value
      return `${is} ${field}: ${value}`
    } else if (field === 'filter') {
      const types = packetTypes(value)
      if (types === null) return 'Error: filter must be all, none, or a CSV of types 0-15 / names (advert,txt_msg,...)'
      slot.filter = types
      return `${is} packet types: ${types}`
    } else if (field === 'password' || field === 'token') slot[field] = secret(value)
    else if (field in SLOT_LENGTH) slot[field] = value
    else return `unknown config: mqtt${number}.${field}`
    return 'OK'
  }

  // `set <key> <value>`: the answer of the node.
  function set(key, value) {
    const slot = key.match(/^mqtt([1-6])\.(\w+)$/), radio = cfg.radio, wifi = cfg.wifi
    if (slot) return setSlot(Number(slot[1]), slot[2], value)
    if (key === 'password') { passwordSet = true; return 'OK' }
    if (key === 'radio') {
      const [freq, bw, sf, cr] = value.split(',').map(Number)
      if (!(freq >= 150 && freq <= 2500 && bw >= 7 && bw <= 500 && sf >= 5 && sf <= 12 && cr >= 5 && cr <= 8)) return 'Error, invalid radio params'
      Object.assign(radio, {freq, bw, sf, cr})
      return 'OK - reboot to apply'
    }
    if (key === 'dutycycle') {
      if (!(value >= 1 && value <= 100)) return 'ERROR: dutycycle must be 1-100'
      radio.af = Math.round((100 / value - 1) * 100) / 100
      return 'OK'
    }
    if (key === 'wifi.txpower') {
      const power = value === 'default' ? 0 : Number(value)
      if (power !== 0 && !(power >= 2 && power <= 20)) return 'Error: must be default or 2..20 (dBm)'
      Object.assign(wifi, {txpower:power, txpower_applied:power || 11})
      return `OK - TX power ${power ? power + ' dBm' : 'default'} (applied ${wifi.txpower_applied} dBm)`
    }
    if (key === 'prv.key') return isKey(value) ? 'OK, reboot to apply!' : 'Error, bad key'
    if (key === 'mqtt.iata' && value && !isIata(value)) return IATA_ERROR
    if (key === 'mqtt.owner' && value && !isKey(value)) return 'Error: public key must be 64 hex characters (32 bytes)'
    if (key === 'name' && /[[\]\\:,?*]/.test(value)) return 'Error, bad chars'
    if (key === 'advert.interval' && Number(value) > 0 && Number(value) < 60) return 'Error: interval range is 60-240 minutes'
    if (key === 'flood.advert.interval' && Number(value) > 0 && Number(value) < 3) return 'Error: interval range is 3-168 hours'

    const setting = SETTINGS[key]
    if (!setting) {
      if (!(key in cfg.other)) return `unknown config: ${key}`
      cfg.other[key] = isSecret(key) ? secret(value) : value
      return 'OK'
    }
    const {part, name, kind} = setting
    if (kind === 'on') cfg[part][name] = value === 'on'
    else if (kind === 'choice') {
      if (!setting.words.includes(value)) return `Error, must be: ${setting.words.join(', ')}`
      cfg[part][name] = value
    } else if (kind === 'number') {
      if (value === '' || !(Number(value) >= setting.min && Number(value) <= setting.max)) return `Error: must be between ${setting.min} and ${setting.max}`
      cfg[part][name] = Number(value)
    } else {
      if (value.length > setting.max) return `Error: ${key} too long (max ${setting.max} chars)`
      cfg[part][name] = isSecret(key) ? secret(value) : key === 'mqtt.iata' ? value.toUpperCase() : key === 'mqtt.ntp' && value === 'none' ? '' : value
    }
    if (key === 'wifi.powersave') return `OK - power save set to ${value}`
    if (key === 'mqtt.iata' && !value) return 'OK - IATA cleared'
    if (key === 'mqtt.ntp') return "OK - saved (NTP sync started; check 'get mqtt.ntp.diag')"
    return 'OK'
  }

  // ── The command line ──────────────────────────────────────────────────────────────────────────
  const count = () => {
    const up = uptime(), recv = 118 + Math.floor(up / 4), sent = 31 + Math.floor(up / 11)
    return {up, recv, sent, errors:3 + Math.floor(up / 900), sentFlood:Math.floor(sent * 0.86), recvFlood:Math.floor(recv * 0.91)}
  }
  const wave = (size, seconds) => Math.round(Math.sin(Date.now() / 1000 / seconds) * size)
  const noise = () => -109 + wave(2, 7) + Math.round(Math.random() * 2)
  const heap = () => 151000 + wave(3500, 13) + Math.round(Math.random() * 900)
  const active = () => cfg.mqtt.slots.map((slot, i) => ({...slot, n:i + 1})).filter(slot => slot.preset !== 'none')
  // A slot connects when it has all it needs.
  function ready(slot) {
    const needs = PRESETS.find(preset => preset.name === slot.preset)?.needs
    if (slot.preset === 'custom') return Boolean(slot.server)
    return Boolean(needs === 'token' ? slot.token : needs === 'userpass' ? slot.username && slot.password : cfg.mqtt.iata || slot.iata)
  }
  const published = slot => ready(slot) && !state.setup ? 40 + Math.floor(uptime() / 5) : 0
  const clock = (date = new Date()) => `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')} - ${date.getUTCDate()}/${date.getUTCMonth() + 1}/${date.getUTCFullYear()} UTC`
  const neighbourKey = i => (((i + 1) * 0x9E3779B1) >>> 0).toString(16).padStart(8, '0')
  // Every node adverts now and then, so its age starts again.
  const heard = i => { const period = 900 + i * 420; return (NEIGHBOURS[i][3] + Math.floor((Date.now() - started) / 1000)) % (NEIGHBOURS[i][3] + period) }

  const GET = {
    'public.key':() => KEY.toUpperCase(), role:() => 'repeater',
    radio:() => [cfg.radio.freq.toFixed(3), cfg.radio.bw, cfg.radio.sf, cfg.radio.cr].join(','),
    dutycycle:() => (100 / (cfg.radio.af + 1)).toFixed(1) + '%',
    'wifi.txpower':() => `${cfg.wifi.txpower ? cfg.wifi.txpower + ' dBm' : 'default'}, applied ${cfg.wifi.txpower_applied} dBm`,
    'wifi.status':() => 'connected, IP: 192.168.1.42, RSSI: -58 dBm', 'link.status':() => 'wifi: connected, IP: 192.168.1.42, RSSI: -58 dBm',
    'link.diag':() => 'wifi:state:connected ip:192.168.1.42', 'link.dns':() => 'dns:192.168.1.1 gw:192.168.1.1',
    'link.ping':() => 'ping gw 192.168.1.1: 3/3 replies, avg 4ms',
    'mqtt.presets':() => PRESETS.map(preset => preset.name).join(', '),
    'mqtt.config.valid':() => active().some(ready) ? 'valid' : 'invalid',
    'mqtt.status':() => [`msgs: ${cfg.mqtt.status ? 'on' : 'off'}`, ...active().map(slot => `${slot.n}: ${slot.preset} (${ready(slot) ? 'ok' : 'wait'})`), 'q:0'].join(', '),
    'mqtt.stats':() => `Free=${heap()} Max=110580 q:0/50 Outbox=0 drops=0/0 |` + active().map(slot => ` s${slot.n}=${published(slot)}/0`).join(''),
    'mqtt.ntp.diag':() => `${cfg.mqtt.ntp || 'pool.ntp.org'}: ok, 14 ms`,
    'mqtt.interval':() => `${cfg.mqtt.interval} minutes (${cfg.mqtt.interval * 60000} ms)`,
    'mqtt.neighbors.interval':() => `${cfg.mqtt.neighbors_interval} hours (${cfg.mqtt.neighbors_interval * 3600000} ms)`,
  }
  function read(key) {
    if (key === 'prv.key') return '(serial only)'
    if (GET[key]) return GET[key]()
    const slot = key.match(/^mqtt([1-6])\.(\w+)$/), setting = SETTINGS[key]
    const value = slot ? cfg.mqtt.slots[slot[1] - 1][slot[2]] : setting ? cfg[setting.part][setting.name] : cfg.other[key]
    if (value === undefined) return undefined
    if (isSecret(key)) return value ? `${MASK} (serial only)` : '(not set)'
    return typeof value === 'boolean' ? value ? 'on' : 'off' : String(value)
  }

  const STATS = {
    'stats-core':() => `{"battery_mv":4112,"uptime_secs":${uptime()},"errors":0,"queue_len":0}`,
    'stats-radio':() => `{"noise_floor":${noise()},"last_rssi":-87,"last_snr":9.50,"tx_air_secs":${Math.floor(uptime() / 90)},"rx_air_secs":${Math.floor(uptime() / 22)}}`,
    'stats-radio-diag':() => { const c = count(); return `state=1(RX), recv=${c.recv}, sent=${c.sent}, errors=${c.errors}, err_flags=0, outbound=no, last_rx=3s ago` },
    'stats-packets':() => { const c = count(); return `{"recv":${c.recv},"sent":${c.sent},"flood_tx":${c.sentFlood},"direct_tx":${c.sent - c.sentFlood},"flood_rx":${c.recvFlood},"direct_rx":${c.recv - c.recvFlood},"recv_errors":${c.errors}}` },
  }
  let channel = 'default', gps = 'share', powersaving = 'off'
  const EXACT = {
    ver:() => `${FIRMWARE} (Build: ${BUILD_DATE})`, board:() => BOARD, clock:() => clock(), region:() => '* F\n nl F\n  nl-ut F',
    memory:() => { const free = heap(); return `Free: ${free}, Min: 131204, Max: 110580, Queue: 0, IntFree: ${free}, IntMax: 110580, PSRAM: 1748000/2097152` },
    neighbors:() => NEIGHBOURS.map((node, i) => ({key:neighbourKey(i).toUpperCase(), age:heard(i), snr:node[2] * 4})).sort((a, b) => a.age - b.age).map(n => `${n.key}:${n.age}:${n.snr}`).join('\n'),
    advert:() => 'OK - Advert sent', 'advert.zerohop':() => 'OK - zerohop advert sent', 'discover.neighbors':() => 'OK - Discover sent',
    'discover.scopes':() => 'OK - scopes queued (18s discovery remaining)', 'clear stats':() => '(OK - stats reset)',
    'log start':() => 'logging on', 'log stop':() => 'logging off', 'log erase':() => 'log erased', 'sensor list':() => 'no custom var',
    gps:() => 'off', 'gps on':() => "Can't find GPS", 'gps off':() => "Can't find GPS", 'gps sync':() => "Can't find GPS", 'gps setloc':() => 'OK', 'gps advert':() => `> ${gps}`,
    powersaving:() => powersaving, 'powersaving on':() => 'Bridge not supported', 'powersaving off':() => { powersaving = 'off'; return 'off' },
    'alert test':() => cfg.other['alert.psk'] || cfg.other['alert.hashtag'] ? 'OK - test alert sent' : 'Error: alert channel not configured (set alert.psk or set alert.hashtag)',
    ping:() => '> ping gw 192.168.1.1: 3/3 replies, avg 4ms',
    'ota check':() => `up to date: ${FIRMWARE.split('-')[0]}`, 'ota update':() => `OK: already up to date: ${FIRMWARE.split('-')[0]}`,
    'ota branch':() => `channel: ${channel} (build: beta)`,
    'stop webconfig':() => { setTimeout(() => { down = true }, 1500); return 'OK - webconfig stopped' },
    erase:() => { erased = true; return 'File system erase: OK' },
    poweroff:() => { setTimeout(() => { down = true }, 1500); return 'OK' }, shutdown:() => { setTimeout(() => { down = true }, 1500); return 'OK' },
    clkreboot:() => { reboot(false); return 'OK' }, ...STATS,
  }
  const BEGINS = [
    [/^get (\S+)$/, key => { const value = read(key); return value === undefined ? `??: ${key}` : `> ${value}` }],
    [/^set (\S+)(?: (.*))?$/, (key, value = '') => set(key, value.trim())],
    [/^password (.+)$/, () => set('password', '')],
    [/^time (\d+)$/, seconds => `OK - clock set: ${clock(new Date(seconds * 1000))}`],
    [/^neighbor\.remove (\S+)$/, key => /^([0-9a-f]{2}){1,32}$/i.test(key) ? 'OK' : 'ERR: bad pubkey'],
    [/^tempradio [\d.]+,[\d.]+,\d+,\d+,(\d+)$/, minutes => `OK - temp params for ${minutes} mins`],
    [/^tempradio /, () => 'Error, invalid params'],
    [/^setperm (\S+) \d+$/, key => isKey(key) ? 'OK' : 'Err - bad params'],
    [/^gps advert (none|share|prefs)$/, policy => { gps = policy; return 'OK' }],
    [/^sensor (?:get|set) /, () => 'null'],
    [/^ping (\S+)$/, address => `> ping ${address}: 3/3 replies, avg 9ms`],
    [/^ota branch (prod|stable|beta|dev|poll|default)$/, name => { channel = {stable:'prod', dev:'beta'}[name] ?? name; return `channel set to ${channel}; run ota update to switch` }],
  ]
  function run(command) {
    if (Object.hasOwn(EXACT, command)) return EXACT[command]()
    for (const [pattern, answer] of BEGINS) {
      const match = command.match(pattern)
      if (match) return answer(...match.slice(1))
    }
    return 'Unknown command in this demo. A real node knows more commands, see the CLI reference of the toolbox.'
  }
  const failed = reply => /^(Err|ERR|err|\(ERR|Unknown command|unknown config|\?\?|Can't find)|: Err/.test(reply)

  // What the page cannot do on a real node either.
  function refused(command) {
    if (command.startsWith('start ota')) return 'start ota needs port 80, which this portal is using. Run it from the serial console, or use `ota update`.'
    if (command.startsWith('start webconfig')) return 'this portal is already running.'
    if (command.startsWith('clock sync')) return 'clock sync takes its time from the caller, which a web request has no way to supply. Use `time <epoch-seconds>` instead.'
    if (command === 'log') return 'log writes the packet log to the serial console, not here, and blocks the radio while it does. Use `log start` / `log stop`.'
    if (command === 'get acl') return 'get acl writes to the serial console, not here.'
    return ''
  }

  // ── The requests of the page ──────────────────────────────────────────────────────────────────
  const reply = (status, body) => ({status, body})
  const error = (status, message, more) => reply(status, {error:message, ...more})
  let batch = null, sequence = null, scanStarted = 0, asked = false

  function config() {
    const shown = structuredClone({radio:cfg.radio, wifi:cfg.wifi, mqtt:cfg.mqtt}), mask = (part, name) => { part[name] = part[name] ? MASK : '' }
    mask(shown.radio, 'ro_password'); mask(shown.wifi, 'pwd'); mask(shown.mqtt, 'snmp_community')
    for (const slot of shown.mqtt.slots) { mask(slot, 'password'); mask(slot, 'token') }
    return shown
  }

  function save({reqid, set:changes = {}, reboot:restart = false}) {
    const entries = Object.entries(changes).map(([key, value]) => [key, String(value)]).filter(([key, value]) => !(isSecret(key) && value === MASK))
    if ('password' in changes && !/^[^\r\n]{1,15}$/.test(changes.password)) return error(400, 'admin password must be 1-15 characters with no line breaks')
    if (!('password' in changes) && passwordNeeded && !passwordSet && (restart || 'wifi.ssid' in changes)) return error(400, 'admin password required for initial setup')
    for (const [key, value] of entries) if (`set ${key} ${value}`.length > MAX_CMD) return error(400, 'value too long', {key})
    if (!entries.length && !restart) return error(400, 'no changes')
    const results = entries.map(([key, value]) => ({key, reply:set(key, value)}))
    const allOk = results.every(result => result.reply.startsWith('OK'))
    keep()
    batch = {reqid, results, all_ok:allOk, reboot:restart && allOk, ready:Date.now() + 600}
    return reply(202, {state:'pending', count:entries.length, reqid})
  }
  function saved(reqid) {
    if (!batch) return reply(200, {state:'idle', reqid})
    if (batch.reqid !== reqid) return error(404, 'unknown request')
    if (Date.now() < batch.ready) return reply(200, {state:'pending', reqid})
    if (batch.reboot) reboot(true)
    const {ready:_, ...result} = batch
    return reply(200, {state:'done', ...result})
  }

  function runAll({reqid, cmds = []}) {
    const commands = cmds.map(command => String(command).trim()).filter(Boolean)
    if (!commands.length) return error(400, 'no commands')
    if (commands.length > MAX_CMDS) return error(413, 'too many commands', {max:MAX_CMDS})
    for (const [i, command] of commands.entries()) {
      if (command.length > MAX_CMD) return error(400, 'command too long')
      if (refused(command)) return error(400, refused(command))
      if (command === 'stop webconfig' && i + 1 < commands.length) return error(400, 'stop webconfig must be the last command')
    }
    if (passwordNeeded && !passwordSet && !commands.some(command => command.startsWith('password '))
      && commands.some(command => command.startsWith('reboot') || command.startsWith('set wifi.ssid '))) {
      return error(400, 'admin password required for initial setup, run `password <new-password>` first')
    }
    sequence = {reqid, commands, results:[], allOk:true, started:Date.now(), reboot:commands.some(command => command.startsWith('reboot'))}
    return reply(202, {state:'running', reqid, total:commands.length})
  }
  function ran(reqid, from) {
    if (!sequence) return reply(200, {state:'idle', reqid})
    if (sequence.reqid !== reqid) return error(404, 'unknown request')
    const due = Math.min(sequence.commands.length, Math.floor((Date.now() - sequence.started) / 180))
    while (sequence.results.length < due) {
      const command = sequence.commands[sequence.results.length]
      const answer = command.startsWith('reboot') ? 'OK - reboot queued' : run(command)
      if (/^(set|password) /.test(command)) sequence.allOk &&= answer.startsWith('OK')
      sequence.results.push({ok:!failed(answer), reply:answer})
      keep()
    }
    const results = sequence.results.slice(from, from + 8), done = from + results.length >= sequence.commands.length
    const answer = {state:done ? 'done' : 'running', reqid, total:sequence.commands.length, from, results}
    if (done) {
      Object.assign(answer, {all_ok:sequence.allOk, reboot:sequence.reboot && sequence.allOk})
      if (sequence.reboot && !sequence.allOk) answer.reboot_withheld = true
      if (answer.reboot) reboot(false)
    }
    return reply(200, answer)
  }

  function statistics() {
    const c = count()
    return {
      uptime_s:c.up, batt_mv:4112, heap_free:heap(), heap_min:131204, heap_max_alloc:110580, noise:noise(), rssi:-87 + wave(6, 5), snr:9.5 + wave(3, 5),
      airtime_s:Math.floor(c.up / 90), rx_airtime_s:Math.floor(c.up / 22), recv:c.recv, sent:c.sent, rx_err:c.errors, sent_flood:c.sentFlood,
      sent_direct:c.sent - c.sentFlood, recv_flood:c.recvFlood, recv_direct:c.recv - c.recvFlood, tx_queue:0, mqtt_queue:0,
      wifi_rssi:state.setup ? null : -58 + wave(2, 9), network_medium:state.setup ? 'wifi-ap' : 'wifi', ip:state.setup ? '192.168.4.1' : '192.168.1.42', ip6:'',
      slots:state.setup ? [] : active().map(slot => {
        const row = {n:slot.n, name:slot.preset, state:ready(slot) ? 'ok' : 'wait', ok:published(slot), err:0}
        if (slot.filter !== 'all') row.filt = slot.filter === 'none' ? 0 : slot.filter.split(',').reduce((mask, type) => mask | 1 << type, 0)
        return row
      }),
    }
  }

  function neighbours() {
    const own = cfg.radio.lat || cfg.radio.lon ? [cfg.radio.lat, cfg.radio.lon].map(degrees => Math.round(degrees * 1e6)) : null
    // They stay where they are when you move the node.
    const home = [52090700, 5121400]
    return {self:own, max:50, list:NEIGHBOURS.map(([name, place, snr], i) =>
      ({key:neighbourKey(i), name, pos:place && [home[0] + place[0], home[1] + place[1]], snr4:snr * 4, age:heard(i)}))}
  }

  function status() {
    return {
      mode:state.setup ? 'setup' : 'lan', auth:state.setup || loggedIn, needs_setup:!cfg.wifi.ssid, name:cfg.radio.name, node_id:KEY.slice(0, 16),
      fw:FIRMWARE, build_date:BUILD_DATE, role:'repeater', board:BOARD, uptime_s:uptime(), runtime_slots:SLOTS, max_slots:SLOTS, active_slots:SLOTS,
      max_cmds:MAX_CMDS, board_cmds:'radio.fem.rxgain', neighbours:true,
    }
  }

  function answer(method, path, query, body) {
    const request = `${method} ${path}`, reqid = body.reqid ?? query.get('reqid')
    if (request === 'GET /api/status') return reply(200, status())
    if (request === 'GET /api/presets') return reply(200, {presets:PRESETS})
    if (request === 'POST /api/login') {
      if (!body.password) return error(401, 'wrong password')
      loggedIn = true
      return reply(200, {ok:true})
    }
    if (request === 'POST /api/portal/exit') return reply(200, {ok:true, url:'http://192.168.4.1'})
    if (!state.setup && !loggedIn) return error(401, 'auth')
    switch (request) {
      case 'POST /api/logout': loggedIn = false; return reply(200, {ok:true})
      case 'GET /api/config': return reply(200, config())
      case 'POST /api/config': return save(body)
      case 'GET /api/config/result': return saved(reqid)
      case 'POST /api/cli': return runAll(body)
      case 'GET /api/cli/result': return ran(reqid, Number(query.get('from')) || 0)
      case 'GET /api/stats': return reply(200, statistics())
      case 'POST /api/reboot': reboot(false); return reply(200, {ok:true})
      case 'GET /api/scan':
        if (query.has('rescan') || !scanStarted) scanStarted = Date.now()
        return reply(200, Date.now() - scanStarted < 1200 ? {state:'scanning'} : {state:'done', networks:NETWORKS})
      case 'GET /api/neighbours':
        if (state.setup) return error(403, 'available after setup')
        if (!asked) { asked = true; return reply(200, {state:'pending'}) }
        return reply(200, neighbours())
      default: return error(404, 'not found')
    }
  }

  // In place of the real one: the page has no way left to reach a network.
  window.fetch = async (address, options = {}) => {
    const url = new URL(address, 'http://node')
    await new Promise(resolve => setTimeout(resolve, 60 + Math.random() * 120))
    if (down) throw new TypeError('The made-up node is restarting')
    const {status:code, body} = answer(options.method ?? 'GET', url.pathname, url.searchParams, options.body ? JSON.parse(options.body) : {})
    return new Response(JSON.stringify(body), {status:code, headers:{'Content-Type':'application/json'}})
  }
})()
