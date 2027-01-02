// A made-up companion radio that lives in this browser tab, for the demo of the companion web page. index.html
// next to it is the page as the firmware ships it (see scripts/update-companion-demo.js); this file stands in for what
// that page normally gets from a radio: its login (fetch), its connection (WebSocket) and the storage of its own site.
// Nothing is sent anywhere, all nodes and messages are invented, and a reload starts the radio again.
// The commands and answers follow scripts/companion_web_mock.py in Dutch-MeshCore/MeshCore.
'use strict'
;(() => {
  const query = new URLSearchParams(location.search)
  const seconds = () => Math.floor(Date.now() / 1000)
  const encoder = new TextEncoder(), decoder = new TextDecoder()
  const utf8 = text => encoder.encode(text)
  const join = (...parts) => {
    const list = parts.map(part => typeof part === 'number' ? [part & 255] : part)
    const out = new Uint8Array(list.reduce((sum, part) => sum + part.length, 0))
    let at = 0
    for (const part of list) { out.set(part, at); at += part.length }
    return out
  }
  const hex = data => Array.from(data, b => b.toString(16).padStart(2, '0')).join('')
  const unhex = text => Uint8Array.from(text.match(/../g) || [], pair => parseInt(pair, 16))
  const fill = (byte, count) => new Uint8Array(count).fill(byte)
  const same = (a, b) => a.length === b.length && a.every((byte, i) => byte === b[i])
  const random = count => crypto.getRandomValues(new Uint8Array(count))
  const pick = list => list[Math.floor(Math.random() * list.length)]
  // Little endian: B and b one byte, H and h two, I and i four.
  function pack(format, ...values) {
    const sizes = {b:1, h:2, i:4}, out = new Uint8Array([...format].reduce((sum, c) => sum + sizes[c.toLowerCase()], 0))
    const view = new DataView(out.buffer)
    let at = 0
    ;[...format].forEach((c, i) => {
      const size = sizes[c.toLowerCase()], value = Math.round(values[i])
      if (size === 1) view.setUint8(at, value)
      else if (size === 2) view.setUint16(at, value, true)
      else view.setUint32(at, value, true)
      at += size
    })
    return out
  }
  const read32 = (data, at = 0) => new DataView(data.buffer, data.byteOffset).getUint32(at, true)
  const padded = (data, size) => join(data.subarray(0, size), fill(0, Math.max(0, size - data.length)))

  // ── Storage ───────────────────────────────────────────────────────────────────────────────────
  // The demo runs in a sandbox without storage, so that it cannot reach that of the toolbox. window.name lasts as long
  // as the tab: enough for the language of the page, which is read after a reload.
  function storage(first = {}, save = () => {}) {
    const kept = new Map(Object.entries(first))
    const methods = {
      getItem:key => kept.get(String(key)) ?? null,
      setItem(key, value) { kept.set(String(key), String(value)); save(kept) },
      removeItem(key) { kept.delete(String(key)); save(kept) },
      clear() { kept.clear(); save(kept) },
      key:index => [...kept.keys()][index] ?? null,
    }
    return new Proxy(methods, {
      get:(_, key) => key === 'length' ? kept.size : methods[key] ?? kept.get(key),
      ownKeys:() => [...kept.keys(), ...Object.keys(methods)],
      getOwnPropertyDescriptor:(target, key) => kept.has(key) ? {value:kept.get(key), enumerable:true, configurable:true}
        : {...Reflect.getOwnPropertyDescriptor(target, key), enumerable:false},
    })
  }
  const NAME = 'dmc-companion-demo:', LASTING = ['language', 'theme', 'aboutData']
  let first = {}
  try { if (window.name.startsWith(NAME)) first = JSON.parse(window.name.slice(NAME.length)) } catch { /* another page */ }
  if (['nl', 'en', 'de'].includes(query.get('lang'))) first.language ??= query.get('lang')
  if (query.get('theme') === 'light') first.theme ??= 'light'
  const local = storage(first, kept => {
    window.name = NAME + JSON.stringify(Object.fromEntries([...kept].filter(([key]) => LASTING.includes(key))))
  })
  const replace = (name, value) => Object.defineProperty(window, name, {value, configurable:true, writable:true})
  replace('localStorage', local)
  replace('sessionStorage', storage())

  // As much of IndexedDB as history.js uses: one table of messages, keyed by seq.
  const tables = new Map()
  const later = work => setTimeout(work, 0)
  replace('indexedDB', {
    open(name) {
      const request = {}, rows = tables.get(name) || new Map()
      tables.set(name, rows)
      const answer = result => ({result})
      const table = {
        getAll:() => answer([...rows.values()].map(row => structuredClone(row))),
        put(row) { rows.set(row.seq, structuredClone(row)); return answer(row.seq) },
        delete(key) { rows.delete(key); return answer() },
        clear() { rows.clear(); return answer() },
      }
      request.result = {
        createObjectStore:() => table, close() {},
        transaction() {
          const transaction = {objectStore:() => table}
          later(() => transaction.oncomplete?.())
          return transaction
        },
      }
      later(() => { request.onupgradeneeded?.(); request.onsuccess?.() })
      return request
    },
    deleteDatabase(name) {
      const request = {}
      tables.delete(name)
      later(() => request.onsuccess?.())
      return request
    },
  })

  // ── Encryption ────────────────────────────────────────────────────────────────────────────────
  // The page only decrypts. What is heard on the air has to be encrypted here, or it cannot match it to a message.
  const K = [], H = []
  for (let n = 2; H.length < 8 || K.length < 64; n++) {
    let prime = true
    for (let i = 2; i * i <= n; i++) if (n % i === 0) prime = false
    if (!prime) continue
    const part = power => Math.floor((Math.pow(n, power) % 1) * 2 ** 32) | 0
    if (H.length < 8) H.push(part(1 / 2))
    if (K.length < 64) K.push(part(1 / 3))
  }
  function sha256(input) {
    const size = Math.ceil((input.length + 9) / 64) * 64, data = padded(join(input, 0x80), size), view = new DataView(data.buffer)
    view.setUint32(size - 4, input.length * 8)
    const state = H.slice(), w = new Int32Array(64), turn = (x, n) => x >>> n | x << 32 - n
    for (let at = 0; at < size; at += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getInt32(at + i * 4)
      for (let i = 16; i < 64; i++) {
        const a = w[i - 15], b = w[i - 2]
        w[i] = w[i - 16] + (turn(a, 7) ^ turn(a, 18) ^ a >>> 3) + w[i - 7] + (turn(b, 17) ^ turn(b, 19) ^ b >>> 10)
      }
      let [a, b, c, d, e, f, g, h] = state
      for (let i = 0; i < 64; i++) {
        const one = h + (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i] | 0
        const two = (turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) + (a & b ^ a & c ^ b & c) | 0
        ;[h, g, f, e, d, c, b, a] = [g, f, e, d + one | 0, c, b, a, one + two | 0]
      }
      ;[a, b, c, d, e, f, g, h].forEach((value, i) => { state[i] = state[i] + value | 0 })
    }
    const out = new DataView(new ArrayBuffer(32))
    state.forEach((value, i) => out.setInt32(i * 4, value))
    return new Uint8Array(out.buffer)
  }
  function hmac(key, data) {
    const pad = padded(key, 64)
    return sha256(join(pad.map(b => b ^ 0x5c), sha256(join(pad.map(b => b ^ 0x36), data))))
  }
  const double = a => (a << 1 ^ (a & 128 ? 0x1b : 0)) & 255
  const sbox = new Uint8Array(256)
  for (let p = 1, q = 1, i = 0; i < 255; i++) {
    p ^= double(p)
    q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255
    if (q & 128) q ^= 9
    const turned = n => (q << n | q >> 8 - n) & 255
    sbox[p] = q ^ turned(1) ^ turned(2) ^ turned(3) ^ turned(4) ^ 0x63
  }
  sbox[0] = 0x63
  function aesEncrypt(key, plain) {
    const keys = new Uint8Array(176), out = padded(plain, Math.ceil(plain.length / 16) * 16)
    keys.set(key)
    for (let i = 16, rc = 1; i < 176; i += 16, rc = double(rc)) {
      for (let j = 0; j < 4; j++) keys[i + j] = keys[i + j - 16] ^ sbox[keys[i - 4 + (j + 1) % 4]]
      keys[i] ^= rc
      for (let j = 4; j < 16; j++) keys[i + j] = keys[i + j - 16] ^ keys[i + j - 4]
    }
    for (let at = 0; at < out.length; at += 16) {
      let s = out.slice(at, at + 16).map((b, j) => b ^ keys[j])
      for (let round = 1; round <= 10; round++) {
        const moved = s.map((_, j) => sbox[s[(j + 4 * (j % 4)) % 16]])
        s = moved.map((b, j) => {
          const c = j & 12, r = j & 3, next = moved[c + (r + 1) % 4]
          const mixed = round === 10 ? b : double(b) ^ double(next) ^ next ^ moved[c + (r + 2) % 4] ^ moved[c + (r + 3) % 4]
          return mixed ^ keys[round * 16 + j]
        })
      }
      out.set(s, at)
    }
    return out
  }
  function encrypted(secret, plain) {
    const text = aesEncrypt(secret.subarray(0, 16), plain)
    return join(hmac(padded(secret, 32), text).subarray(0, 2), text)
  }
  const groupPayload = (secret, stamp, text) => join(sha256(secret)[0], encrypted(secret, join(stamp, 0, text)))

  // ── The invented mesh ─────────────────────────────────────────────────────────────────────────
  const LANG = first.language || 'nl'
  const words = {
    nl:{
      hello:'Hoi! Deze demo draait helemaal in je browser. Stuur gerust iets terug.', welcome:'Welkom in de room. Alles hier is verzonnen.',
      chat:[['Anouk', 'Goedemorgen allemaal'], ['Joris', 'Iemand die de repeater op de Heuvel hoort?'], ['Mila', 'Ja, 2 hops vanaf hier'],
        ['Sven', 'Nieuwe antenne staat, wat een verschil'], ['Anouk', '@[Demo-radio] leuk dat je er bent'], ['Joris', 'Test vanaf de fiets'],
        ['Mila', 'Ontvangst is hier prima vandaag'], ['Sven', 'Vanavond nog iemand op het kanaal?']],
      spam:['WIN NU gratis munten!!!', 'Gratis munten, klik snel!!!', 'LAATSTE KANS gratis munten!!!'], spammer:'VluggeJapie',
      answers:['Duidelijk ontvangen!', 'Goed te horen hier.', 'Haha, werkt prima zo.', 'Bedankt, ik kijk er even naar.'],
    },
    en:{
      hello:'Hi! This demo runs entirely in your browser. Feel free to send something back.', welcome:'Welcome to the room. Everything here is made up.',
      chat:[['Anouk', 'Good morning everybody'], ['Joris', 'Does anyone hear the repeater on the Heuvel?'], ['Mila', 'Yes, 2 hops from here'],
        ['Sven', 'New antenna is up, what a difference'], ['Anouk', '@[Demo-radio] good to have you here'], ['Joris', 'Testing from my bike'],
        ['Mila', 'Reception is great here today'], ['Sven', 'Anyone on the channel tonight?']],
      spam:['WIN free coins NOW!!!', 'Free coins, click fast!!!', 'LAST CHANCE free coins!!!'], spammer:'VluggeJapie',
      answers:['Received loud and clear!', 'You come in fine here.', 'Haha, works great.', 'Thanks, I will have a look.'],
    },
    de:{
      hello:'Hi! Diese Demo läuft ganz in deinem Browser. Schick ruhig etwas zurück.', welcome:'Willkommen im Room. Hier ist alles erfunden.',
      chat:[['Anouk', 'Guten Morgen zusammen'], ['Joris', 'Hört jemand den Repeater auf dem Heuvel?'], ['Mila', 'Ja, 2 Hops von hier'],
        ['Sven', 'Neue Antenne steht, was für ein Unterschied'], ['Anouk', '@[Demo-radio] schön, dass du da bist'], ['Joris', 'Test vom Fahrrad'],
        ['Mila', 'Empfang ist heute prima hier'], ['Sven', 'Heute Abend jemand auf dem Kanal?']],
      spam:['JETZT gratis Münzen!!!', 'Gratis Münzen, schnell klicken!!!', 'LETZTE CHANCE gratis Münzen!!!'], spammer:'VluggeJapie',
      answers:['Laut und deutlich empfangen!', 'Kommst hier gut an.', 'Haha, klappt prima.', 'Danke, ich schaue mal.'],
    },
  }[['nl', 'en', 'de'].includes(LANG) ? LANG : 'nl']

  const OK = pack('B', 0), UNSUPPORTED = pack('BB', 1, 1), MISSING = pack('BB', 1, 2), INVALID = pack('BB', 1, 6), WAITING = pack('B', 0x83)
  const keyOf = name => { const key = sha256(utf8('demo ' + name)); key[0] = key[0] % 254 + 1; return key }
  const contact = (name, kind, hops, [lat, lon] = [0, 0], flags = 0, ago = 300, path = []) => join(keyOf(name), kind, flags, hops,
    padded(Uint8Array.from(path), 64), padded(utf8(name), 32), pack('IiiI', seconds() - ago, lat * 1e6, lon * 1e6, seconds()))
  const channel = (name, key) => join(padded(utf8(name), 32), key)
  const hashtag = name => channel(name, sha256(utf8(name)).subarray(0, 16))
  function message(source, body, {path = 2, kind = 0, time = seconds()} = {}) {
    const direct = typeof source !== 'number'
    return join(direct ? 16 : 17, 245, 0, 0, direct ? source.subarray(0, 6) : source, pack('BBI', path, kind, time), utf8(body))
  }
  const HILL = keyOf('Heuvel'), HARBOUR = keyOf('Haven'), TOWER = keyOf('Watertoren'), ROOM = keyOf('Room Midden')

  class Remote {
    constructor(name, room, position) {
      Object.assign(this, {name, room, position, role:null, password:'admin'})
      this.values = {name, radio:'869.618,62.5,7,5', tx:'22', 'advert.interval':'240', 'flood.max':'10', repeat:'on'}
      const near = [HARBOUR, TOWER, keyOf('Anouk'), keyOf('Polder'), keyOf('Kerkplein')].filter(key => !same(key, keyOf(name)))
      this.neighbors = near.map((key, i) => join(key.subarray(0, 6), pack('Ib', 60 + 340 * i, 40 - 17 * i)))
    }
    cli(line) {
      if (line === 'ver') return '> v1.19.0.1 (demo)'
      if (line === 'advert') return 'OK - Advert sent'
      if (line === 'reboot') return null
      if (line.startsWith('neighbor.remove ')) {
        const prefix = line.slice(16).toLowerCase()
        if (prefix.length % 2) return 'ERR: bad pubkey'
        this.neighbors = this.neighbors.filter(row => !hex(row).startsWith(prefix))
        return 'OK'
      }
      if (line.startsWith('password ')) { this.password = line.slice(9); return 'password now: ' + line.slice(9) }
      const [, verb, key, value] = line.match(/^(get|set) (\S+) ?(.*)$/) || []
      if (verb === 'get' && key in this.values) return '> ' + this.values[key]
      if (verb === 'set' && key in this.values && value) { this.values[key] = value; return key === 'radio' ? 'OK - reboot to apply' : 'OK' }
      return 'Unknown command'
    }
    response(code, key, arg, tag) {
      const prefix = key.subarray(0, 6), header = pack('BBI', 0x8c, 0, tag), {room} = this
      // AES blocks: 4 skipped bytes and the answer fill whole ones.
      const pad = data => padded(data, Math.ceil((data.length + 4) / 16) * 16 - 4)
      const owner = utf8(this.values.name + '\nDemo')
      if (code === 57) return room ? null : join(header, pad(join(pack('I', seconds()), owner)))
      if (code === 26) {
        // Any password will do here, except that a guest stays a guest.
        const text = decoder.decode(arg)
        this.role = text === '' || text === 'guest' ? 0 : 3
        return join(0x85, Number(this.role === 3), prefix, pack('IBB', seconds(), this.role, 2))
      }
      if (this.role === null) return null
      if (code === 27) return join(0x87, 0, prefix, pack('HHhhIIIIIIIIHhHH', 4085, 1, -113, -96, 12049, 3875, 1502, 435780, 312, 3563, 8231,
        3818, 0, 34, 5, 34), room ? pack('HH', 123, 420) : pack('II', 14506, 12))
      if (code === 39) return join(0x8b, 0, prefix, pad(unhex('00740198016700d701685a')))
      if (arg[0] === 3 && arg.length === 9) return join(header, pad(unhex('00740198016700d7' + (this.role === 0 || arg[1] === 255 ? '' : '01685a'))))
      if (!room && arg.length === 1 && arg[0] === 7) return join(header, pad(join(utf8('v1.19.0.1 (demo)\n'), owner)))
      if (arg[0] === 5 && !arg[1] && !arg[2] && this.role === 3) return join(header, pad(join(radio.key.subarray(0, 6), 3)))
      if (!room && arg[0] === 6 && !arg[1] && arg.length === 11 && !arg[5] && arg[6] === 6) {
        const from = arg[3] | arg[4] << 8, rows = this.neighbors.slice(from, from + arg[2])
        return join(header, pad(join(pack('HH', this.neighbors.length, rows.length), ...rows)))
      }
      return null
    }
  }

  // ── The message filter ────────────────────────────────────────────────────────────────────────
  // It works on the invented messages: what a rule matches does not reach the page, and is counted.
  // A pattern of SenderRules.h as a regular expression: a name matches whole, or its start with * at the end; a text
  // matches anywhere, with ^ and $ for its start and end.
  function patternOf(pattern, name) {
    const literal = text => text.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&')
    const alternatives = ['']
    let ends = name ? '$' : ''
    const close = () => { alternatives.push(alternatives.pop() + ends) }
    for (let i = 0; i < pattern.length; i++) {
      const c = pattern[i], last = i === pattern.length - 1 || pattern[i + 1] === '|', at = alternatives.length - 1
      const set = c === '[' && pattern.slice(i).match(/^\[(\^?)(\]?(?:\\.|[^\]])*)\]/), count = c === '{' && pattern.slice(i).match(/^\{\d+(,\d*)?\}/)
      if (c === '|') { close(); alternatives.push(''); ends = name ? '$' : '' }
      else if (c === '\\' && i + 1 < pattern.length) alternatives[at] += pattern[++i] === 's' ? '\\s' : literal(pattern[i])
      else if (set) { alternatives[at] += `[${set[1]}${set[2].replace(/[[\]]/g, '\\$&')}]`; i += set[0].length - 1 }
      else if (count) { alternatives[at] += count[0]; i += count[0].length - 1 }
      else if (c === '.' && pattern[i + 1] === '{') alternatives[at] += '[^]'
      else if (last && c === '$') ends = '$'
      else if (last && name && c === '*') ends = ''
      else if (!name && c === '^' && !alternatives[at]) alternatives[at] += '^'
      else alternatives[at] += literal(c)
    }
    close()
    try { return new RegExp(alternatives.map(one => (name ? '^' : '') + one).join('|')) } catch { return /(?!)/ }
  }
  class Filter {
    constructor() { this.reset() }
    reset() {
      Object.assign(this, {on:false, malformed:false, age:0, path:[], sender:new Map(), text:new Map(), sig:Array(8).fill(null),
        first:0, allow:[], key:new Map(), forged:[], run:3, dry:false, echo:0, shown:new Map(), hits:new Map()})
    }
    count(name) { return this.hits.get(name) || 0 }
    hit(name) { this.hits.set(name, this.count(name) + 1); return !this.dry }
    // True: hide this message.
    hides(slot, sender, text) {
      if (!this.on) return false
      const id = [slot, sender.trim(), text.trim()].join('\0'), now = Date.now()
      if (this.echo && now - this.shown.get(id) < this.echo * 60000) return this.hit('echo')
      const hidden = this.rulesHide(sender, text)
      if (this.echo && !hidden) this.shown.set(id, now)
      return hidden
    }
    rulesHide(sender, text) {
      const matches = (pattern, value, name = true) => patternOf(pattern, name).test(value)
      if (this.allow.some(pattern => matches(pattern, sender))) return false
      for (const kind of ['sender', 'text']) for (const pattern of this[kind].keys()) {
        if (matches(pattern, kind === 'sender' ? sender : text, kind === 'sender')) { this.hit(kind); return this.hit(kind + ' ' + pattern) }
      }
      for (const [i, rule] of this.sig.entries()) {
        const parts = rule ? rule.split(' ').map(part => part.split(/=(.*)/s)) : []
        const known = parts.filter(([name]) => name === 'sender' || name === 'text')
        if (known.length && known.length === parts.length && known.every(([name, value]) => matches(value, name === 'sender' ? sender : text, name === 'sender'))) return this.hit('sig ' + i)
      }
      return false
    }
    pages(items, start, between) {
      const from = /^\d+$/.test(start || '') ? Number(start) : 1
      let out = ''
      for (let rank = from; rank <= items.length; rank++) {
        const item = (out ? between : '') + items[rank - 1]
        if (out.length + item.length + 12 > 158) return `${out}${between}more: ${rank}`
        out += item
      }
      return out || 'None'
    }
    echoLine() { return this.echo ? `> Echo: max ${this.echo}m, hidden ${this.count('echo')}` : '> Filter: echo off' }
    ageLine() { return this.age ? `> Message age: max ${this.age}m, dropped 0` : '> Filter: message age limit off' }
    command(line) {
      const [sub, ...args] = line.split(/\s+/).slice(1).filter(Boolean), [arg] = args
      const RULE = '> filter sender|text [ list | add <pattern> [secs] [prob] | remove <pattern> ]'
      const help = {
        help:'> filter [ help | on | off | reset | stats | malformed | age | path | sender | text ]',
        stats:'> filter stats [ malformed | age | path | sender | text ]',
        path:'> filter path [ list | add | remove ] <hex prefix, 2-8 digits>', sender:RULE, text:RULE,
        sig:'> filter sig [ list | get <n> | remove <n> | add ] sender=<p> text=<p> path=<hex> hops=<n or n-m>',
        allow:'> filter allow [ list | add <sender> | remove <sender> ]',
        forged:'> filter forged [ list [from] | clear | add <hash,hash,...> | remove <hash,...> | run <2-8> ]',
        key:'> filter key [ list [from] | clear | add <hex 8-16 digits> [secs] | remove <hex> ]',
      }
      if (!sub) return `> Filter ${this.on ? 'on' : 'off'}: Hidden [ Malformed: 0 | Age: 0 | Path: 0 | Sender: ${this.count('sender')} | Text: ${this.count('text')} ]${this.dry ? ' (dry-run)' : ''}`
      if (!args.length) {
        if (sub === 'on' || sub === 'off') { this.on = sub === 'on'; return `> Filter: ${sub}` }
        if (sub === 'reset') { this.reset(); return '> Filter: preferences reset' }
        if (sub === 'dryrun') return '> Filter: dry-run ' + (this.dry ? 'on' : 'off')
        if (sub === 'malformed') return '> Filter: malformed text scan ' + (this.malformed ? 'on' : 'off')
        if (sub === 'age') return this.ageLine()
        if (sub === 'echo') return this.echoLine()
        if (sub === 'rules') return `> Rules: sender ${this.sender.size}/64 max 48, text ${this.text.size}/64 max 64, cut short 0`
        return help[sub] || '> Filter: command error'
      }
      const keys = () => [...this.key].map(([key, secs]) => `${key} ${secs ? secs + 's' : 'block'}`)
      const sigs = show => this.sig.flatMap((rule, i) => rule ? [show(i + 1, rule)] : []).join(', ') || 'None'
      if (sub === 'stats') return {
        malformed:() => '> Filter: no malformed drops recorded', age:() => this.ageLine(), echo:() => this.echoLine(),
        path:() => this.path.map(prefix => prefix + ': 0').join() || 'None',
        sender:() => [...this.sender.keys()].map(p => `${p}: ${this.count('sender ' + p)}`).join() || 'None',
        text:() => [...this.text.keys()].map(p => `${p}: ${this.count('text ' + p)}`).join() || 'None',
        sig:() => sigs(n => `${n}: ${this.count('sig ' + (n - 1))}`), allow:() => this.allow.map(name => name + '@any: 0').join(', ') || 'None',
        key:() => this.pages(keys().map(row => row + ': 0'), args[1], ', '),
        forged:() => this.forged.length ? `> Forged: ${this.forged.length} hashes, run ${this.run}, dropped 0` : '> Filter: forged list empty, inactive',
      }[arg]?.() ?? help.stats
      if (sub === 'help') return {limits:'> filter [age|echo]\n> filter stats [age|echo]', route:'> filter [path|key|forged]\n> filter stats [path|key|forged]',
        content:'> filter [sender|text|sig|allow|malformed]\n> filter stats [sender|text|sig|allow|malformed]'}[arg] || '> Filter: command error'
      if (sub === 'dryrun' || sub === 'malformed') {
        if (arg !== 'on' && arg !== 'off') return `> Filter: syntax error 'filter ${sub} <on | off>'`
        this[sub === 'dryrun' ? 'dry' : 'malformed'] = arg === 'on'
        return `> Filter: ${sub === 'dryrun' ? 'dry-run' : 'malformed scan'} ${arg}`
      }
      if (sub === 'age') {
        if (arg !== 'off' && !(/^\d+$/.test(arg) && Number(arg) <= 10080)) return '> Filter: error <minutes> range is 1-10080, or off'
        this.age = arg === 'off' ? 0 : Number(arg)
        return '> Filter: OK'
      }
      if (sub === 'echo') {
        if (arg !== 'off' && !(/^\d+$/.test(arg) && Number(arg) <= 1440)) return '> Filter: error <minutes> range is 1-1440, or off'
        this.echo = arg === 'off' ? 0 : Number(arg)
        if (!this.echo) this.shown.clear()
        return '> Filter: OK'
      }
      if (sub === 'path') return this.paths(args, help.path)
      if (sub === 'forged') return this.forgedHops(args, help.forged)
      if (sub === 'key') return this.keyRules(args, keys, help.key)
      if (sub === 'allow') return this.allows(args, help.allow)
      if (sub === 'sig') return this.signatures(args, sigs, help.sig)
      if (sub !== 'sender' && sub !== 'text') return '> Filter: command error'
      const rules = this[sub]
      if (arg === 'get') {
        if (!(/^\d+$/.test(args[1] || '') && args[1] >= 1 && args[1] <= 64)) return '> Filter: error <rule> range is 1-64'
        const row = [...rules][args[1] - 1]
        return row ? `> ${row[1][0]} ${row[1][1]} ${this.count(sub + ' ' + row[0])} 0 ${row[0]}` : '> empty'
      }
      if (arg === 'list') return [...rules].map(([p, [secs, prob]]) => p + (secs ? ` throttle ${secs}s` : ' block') + (prob < 100 ? ` ${prob}%` : '')).join() || 'None'
      if (args.length < 2 || arg !== 'add' && arg !== 'remove') return RULE
      const [, pattern, secs = '0', prob = '100'] = args
      if (arg === 'remove') return rules.delete(pattern) ? `> Filter: ${sub} ${pattern} removed` : 'Failed'
      if (!(/^\d+$/.test(secs) && secs <= 65535 && /^\d+$/.test(prob) && prob > 0 && prob <= 100)) return '> Filter: error <secs> range is 0-65535, <prob> range is 1-100'
      const longest = sub === 'sender' ? 48 : 64
      if (utf8(pattern).length > longest) return `> Filter: error <pattern> max ${longest} chars`
      if (!rules.has(pattern) && rules.size >= 64) return 'Failed'
      rules.set(pattern, [Number(secs), Number(prob)])
      return `> Filter: ${sub} ${pattern} added`
    }
    paths([what, value], help) {
      if (what === 'list') return this.path.join() || 'None'
      if (what === 'first') {
        if (value && !/^([123]|off)$/.test(value)) return '> Filter: error path first is 1-3 or off'
        if (value) this.first = value === 'off' ? 0 : Number(value)
        return '> Filter: path match ' + (this.first ? `first ${this.first} hop${this.first > 1 ? 's' : ''}` : 'any hop')
      }
      if (!value || what !== 'add' && what !== 'remove') return help
      const prefix = value.toUpperCase()
      if (!/^([0-9A-F]{2}){1,4}$/.test(prefix)) return '> Filter: error path prefix is 2-8 hex digits'
      if ((what === 'add') === this.path.includes(prefix) || what === 'add' && this.path.length >= 8) return 'Failed'
      this.path = what === 'add' ? [...this.path, prefix] : this.path.filter(item => item !== prefix)
      return `> Filter: path ${prefix} ${what === 'add' ? 'added' : 'removed'}`
    }
    forgedHops([what, value], help) {
      if (what === 'list') return this.pages(this.forged, value, ',')
      if (what === 'clear') { this.forged = []; return '> Filter: forged list cleared' }
      if (what === 'run') {
        if (value && !/^[2-8]$/.test(value)) return '> Filter: error forged run is 2-8'
        if (value) this.run = Number(value)
        return `> Filter: forged run ${this.run}`
      }
      if (what !== 'add' && what !== 'remove' || !value) return help
      const hashes = value.toUpperCase().split(',')
      if (!hashes.every(item => /^([0-9A-F]{4}|[0-9A-F]{6})$/.test(item))) return '> Filter: error forged hash is 4 or 6 hex digits, comma separated'
      const add = what === 'add', changed = [...new Set(hashes)].filter(item => this.forged.includes(item) !== add)
      if (add && this.forged.length + changed.length > 128) return `> Filter: error forged list is full (${this.forged.length}/128), nothing added`
      this.forged = add ? [...this.forged, ...changed] : this.forged.filter(item => !changed.includes(item))
      return `> Filter: forged ${add ? 'added' : 'removed'} ${changed.length}, ${add ? 'already' : 'not'} listed ${hashes.length - changed.length}, total ${this.forged.length}/128`
    }
    keyRules([what, value, secs = '0'], keys, help) {
      if (what === 'list') return this.pages(keys(), value, ', ')
      if (what === 'clear') { this.key.clear(); return '> Filter: key rules cleared' }
      if (what !== 'add' && what !== 'remove' || !value) return help
      const key = value.toUpperCase()
      if (!/^([0-9A-F]{2}){4,8}$/.test(key)) return '> Filter: error key prefix is 8-16 hex digits'
      if (what === 'remove') return this.key.delete(key) ? `> Filter: key ${key} removed` : 'Failed'
      if (!(/^\d+$/.test(secs) && secs <= 65535)) return '> Filter: error <secs> range is 0-65535 (0 = block)'
      if (!this.key.has(key) && this.key.size >= 8) return '> Filter: error key list is full'
      this.key.set(key, Number(secs))
      return `> Filter: key ${key} added`
    }
    allows([what, name], help) {
      if (what === 'list') return this.allow.map(one => one + '@any').join() || 'None'
      if (!['add', 'remove', 'get'].includes(what) || !name) return help
      if (what === 'get') {
        if (!/^[1-8]$/.test(name)) return '> Filter: error <rule> range is 1-8'
        return this.allow[name - 1] ? `> 0 ${this.allow[name - 1]}` : '> empty'
      }
      if (name.length > 15) return '> Filter: error <sender> max 15 chars'
      if ((what === 'add') === this.allow.includes(name) || what === 'add' && this.allow.length >= 8) return 'Failed'
      this.allow = what === 'add' ? [...this.allow, name] : this.allow.filter(one => one !== name)
      return `> Filter: allow ${name} on any ${what === 'add' ? 'added' : 'removed'}`
    }
    signatures([what, ...args], sigs, help) {
      if (what === 'list') return sigs((n, rule) => `${n} ${rule}`)
      if ((what === 'get' || what === 'remove') && args.length) {
        if (!/^[1-8]$/.test(args[0])) return '> Filter: error <n> range is 1-8'
        const rule = this.sig[args[0] - 1]
        if (!rule) return what === 'get' ? '> empty' : 'Failed'
        if (what === 'get') return `> ${this.count('sig ' + (args[0] - 1))} ${rule}`
        this.sig[args[0] - 1] = null
        return `> Filter: signature ${args[0]} removed`
      }
      const given = Object.fromEntries(args.map(word => word.split(/=(.*)/s).slice(0, 2)))
      const names = ['sender', 'text', 'path', 'hops']
      if (what !== 'add' || !args.length || Object.entries(given).some(([name, value]) => !names.includes(name) || !value)) return help
      for (const [name, limit] of [['sender', 15], ['text', 23]]) if (utf8(given[name] || '').length > limit) return `> Filter: error ${name} max ${limit} chars`
      if (given.path && !/^([0-9A-Fa-f]{2}){1,4}$/.test(given.path)) return '> Filter: error path prefix is 2-8 hex digits'
      if (given.path) given.path = given.path.toUpperCase()
      if (given.hops) {
        const [, low, high = low] = given.hops.match(/^(\d{1,2})(?:-(\d{1,2}))?$/) || [0, 1, 0]
        if (Number(low) > Number(high) || high > 63) return '> Filter: error hops is 0-63, or a range such as 0-3'
        given.hops = Number(low) === Number(high) ? String(Number(low)) : `${Number(low)}-${Number(high)}`
      }
      const rule = names.filter(name => given[name]).map(name => `${name}=${given[name]}`).join(' '), slot = this.sig.indexOf(null)
      if (this.sig.includes(rule) || slot < 0) return 'Failed'
      this.sig[slot] = rule
      return `> Filter: signature ${slot + 1} added`
    }
  }

  // ── The radio ─────────────────────────────────────────────────────────────────────────────────
  const radio = {
    filter:new Filter(), socket:null, history:[], read:0, sequence:0, started:performance.now() - (290 * 300 + 100) * 1000,
    down:0, web:true, login:false, password:'', session:false,
    settings:{buzzer:'on', 'ui.auto_off_delay':'15', 'ui.auto_off_keep_msgs':'0', 'ui.auto_off_blank':'0', 'ui.show_clock':'0', 'ui.backlight_delay':'15',
      'ui.backlight_on_keys':'0', 'ui.backlight_on_msgs':'0', 'ui.gps_action':'toggle', 'ui.nd_name':'1', 'ui.max_partial':'0', af:'9',
      dutycycle:'10.0% (auto)', 'int.thresh':'0', rxdelay:'0', 'multi.acks':'0', cad:'on', 'radio.rxgain':'on', 'radio.fem.rxgain':'on',
      'wifi.ssid':'Demo Wi-Fi', 'wifi.enabled':'1', 'tz.offset':'1.0', snmp:'off', 'ble.enabled':'0', ntp:'off', 'ntp.server':'pool.ntp.org'},
    meshClock:'off', gps:{on:true, period:60, firstfix:0}, multiplier:4.9, battery:3910, ota:'', temp:null, name:utf8('Demo-radio'), power:22,
    location:pack('ii', 52.09e6, 5.12e6), params:pack('IIBB', 869618, 62500, 7, 5), manual:1, repeat:0, clock:0, pathMode:1, pin:0,
    multi:0, policy:0, telemetry:1, tuning:pack('II', 0, 9000), auto:pack('BB', 4, 0), variables:{gps:'1', gps_interval:'60'}, scope:new Uint8Array(),
    override:pack('B', 0), pathSize:255, private:fill(0x5e, 64), key:keyOf('Demo-radio'),
    slots:[channel('Public', unhex('8b3387e9c5cdea6ac9e5edbaa115cd72')), hashtag('#demo'), hashtag('#test'), ...Array.from({length:5}, () => fill(0, 48))],
    people:new Map(), remotes:new Map(), hiddenSlots:new Set(),
  }
  const [hillHash, harbourHash] = [HILL, HARBOUR].map(key => key.subarray(0, 2))
  for (const row of [
    contact('Anouk', 1, 0x42, [52.115, 5.095], 1, 120, [...hillHash, ...harbourHash]), contact('Joris', 1, 255, [52.035, 5.19], 0, 5400),
    contact('Heuvel', 2, 0, [52.14, 5.2], 1, 400), contact('Haven', 2, 0x41, [52.06, 5.02], 0, 1900, [...hillHash]),
    contact('Watertoren', 2, 255, [52.02, 5.27], 0, 9000), contact('Room Midden', 3, 0x41, [52.1, 5.16], 0, 700, [...hillHash]),
    contact('Weerstation', 4, 0, [52.08, 5.1], 0, 250),
  ]) radio.people.set(hex(row.subarray(0, 32)), row)
  radio.adverts = new Map(radio.people)
  for (const [name, room] of [['Heuvel', false], ['Haven', false], ['Watertoren', false], ['Room Midden', true]]) radio.remotes.set(hex(keyOf(name)), new Remote(name, room))
  const nearby = [[HILL, 2, 38, 30], [ROOM, 3, 22, 15], [HARBOUR, 2, -11, 7], [keyOf('Weerstation'), 4, 35, 33]]
  const newcomer = contact('Mila', 1, 0x41, [52.07, 5.17], 0, 5, [...hillHash])

  // A page that asked gets each packet with its time and frequency error, see companion_rx_log_reference.md of the firmware.
  let measured = false, packetNumber = 0
  const clock = () => Math.floor(performance.now())
  function withDetails(frame) {
    const raw = frame.subarray(3), at = raw[0] % 4 % 3 ? 1 : 5, width = (raw[at] >> 6) + 1, count = raw[at] & 63
    // Every repeater is off by its own amount, and wobbles a little.
    const by = count ? raw[at + 1 + width * (count - 1)] : 60
    const offset = Math.round(((by * 37 % 61 - 30) * 7.6) + (Math.random() - .5) * 16), number = packetNumber++, frames = []
    for (let from = 0; from < raw.length; from += 159) {
      frames.push(join(0xd3, frame.subarray(1, 3), number, raw.length, from, pack('Ii', clock(), offset), raw.subarray(from, from + 159)))
    }
    return frames
  }
  const send = (...frames) => {
    for (const frame of frames.flatMap(one => measured && one[0] === 0x88 ? withDetails(one) : [one])) radio.socket?.deliver(frame)
  }
  const after = (ms, work) => setTimeout(() => { if (radio.socket) work() }, ms)
  const store = row => { radio.history.push(row); if (radio.history.length > 128) { radio.history.shift(); radio.read = Math.max(0, radio.read - 1) } }
  // The raw packet as heard: signal, header (type and route), path, payload.
  const heard = (type, path, payload, snr = 5 + Math.random() * 7, rssi = -118 + snr * 4) =>
    send(join(pack('Bbb', 0x88, snr * 4, rssi), type << 2 | 1, path, payload).subarray(0, 176))
  const route = keys => join(0x40 | keys.length, ...keys.map(key => key.subarray(0, 2)))

  function say(slot, sender, body, path = [HILL]) {
    const secret = radio.slots[slot]?.subarray(32)
    if (!secret || !secret.some(Boolean)) return
    const time = seconds(), text = `${sender}: ${body}`, payload = groupPayload(secret, pack('I', time), utf8(text))
    heard(5, route(path), payload)
    if (!radio.filter.hides(slot, sender, body)) {
      store(message(slot, text, {path:0x40 | path.length, time}))
      send(WAITING)
    }
    after(400, () => heard(5, route([...path, HARBOUR]), payload))
  }
  const sharedSecret = key => sha256(join(key, radio.key))
  function whisper(key, body) {
    const time = seconds(), payload = join(radio.key[0], key[0], encrypted(sharedSecret(key), join(pack('I', time), 0, utf8(body))))
    heard(2, route([HILL]), payload)
    store(message(key, body, {path:0x41, time}))
    send(WAITING)
  }
  function advert(name, kind, [lat, lon], path) {
    const key = keyOf(name)
    heard(4, route(path), join(key, pack('I', seconds()), random(64), 0x90 | kind, pack('ii', lat * 1e6, lon * 1e6), utf8(name)))
  }

  // What repeaters send on, so that the page can count it.
  function echoes(data, peer) {
    const stamp = data.subarray(3, 7), secret = !peer && radio.slots[data[2]].subarray(32)
    const payload = peer ? join(peer[0], radio.key[0], encrypted(sharedSecret(peer.subarray(0, 32)), join(stamp, data[2], data.subarray(13))))
      : groupPayload(secret, stamp, join(radio.name, utf8(': '), data.subarray(7)))
    if (peer && peer[34] !== 255) return
    const width = 1 + (radio.pathSize === 255 ? radio.pathMode : radio.pathSize), region = radio.override[0] === 1 ? new Uint8Array()
      : radio.override.length > 1 ? radio.override.subarray(1) : radio.scope.subarray(31)
    const code = region.length ? join(hmac(region, join(peer ? 2 : 5, payload)).subarray(0, 2), 0, 0) : new Uint8Array()
    const hops = [HILL, HARBOUR, TOWER].map(key => key.subarray(0, width))
    for (let i = 0; i < 1 + Math.floor(Math.random() * 3); i++) after(350 + i * 550, () =>
      send(join(pack('Bbb', 0x88, 34 - i * 13, -87 - i * 8), (peer ? 8 : 20) + Number(!region.length), code, (width - 1) << 6 | i + 1, ...hops.slice(0, i + 1), payload).subarray(0, 176)))
  }

  function sample(number) {
    const busy = 1 + Math.sin(number * Math.PI * 2 / 288), wobble = number * 7919 % 101 / 101, received = Math.floor(8 + 14 * busy + 9 * wobble)
    return pack('HbbbBHHHHHHHHHHHH', 4000 + 90 * Math.cos(number * Math.PI * 2 / 288), Math.trunc(-117 + 3 * busy + 3 * wobble), Math.trunc(-96 + 22 * wobble),
      Math.trunc(-12 + 50 * wobble), 0, Math.floor(4 + 40 * wobble), received * 9, received, Math.floor(1 + 4 * wobble), Math.floor(3 * wobble),
      Math.floor(118 - 6 * wobble), ...[.3, .08, .25, .15, .17, .05].map(part => Math.floor(received * part)))
  }
  const uptime = () => Math.floor((performance.now() - radio.started) / 1000)
  function keptSamples(first) {
    const up = uptime(), count = Math.floor(up / 300), from = Math.max(first, count - 288), rows = []
    while (rows.length < 5 && from + rows.length < count) rows.push(sample(from + rows.length))
    return join(pack('BBBHIIIB', 24, 208, 1, 300, count, up % 300, from, rows.length), ...rows)
  }

  function trace(data) {
    const path = data.subarray(10), flags = data[9], width = 1 << (flags & 3), count = path.length / width
    if (count > 63 || count % 1) return [INVALID]
    const hops = Array.from({length:count}, (_, i) => hex(path.subarray(i * width, (i + 1) * width)))
    const repeaters = [...radio.remotes].filter(([, remote]) => !remote.room).map(([key]) => key)
    if (hops.every(hop => repeaters.some(key => key.startsWith(hop))) && [HILL, HARBOUR].some(key => hex(key).startsWith(hops.at(-1)))) {
      const levels = Uint8Array.from({length:count}, (_, i) => i % 2 ? 37 - 9 * i : 28 + i)
      after(600, () => {
        send(join(0x88, 0x0c, 0xa9, 0x26, count, levels, data.subarray(1)).subarray(0, 176))
        send(join(0x89, 0, path.length, flags, data.subarray(1, 9), path, levels, 0x1c))
      })
    }
    return [join(6, 0, data.subarray(1, 5), pack('I', 500 + 1450 * (count + 1)))]
  }

  function restart() {
    radio.down = Date.now() + 4000
    radio.started = performance.now()
    radio.socket?.drop()
  }

  // ── Text commands ─────────────────────────────────────────────────────────────────────────────
  const onOff = value => ({1:'1', on:'1', 0:'0', off:'0'})[value]
  function webCommand(line) {
    const [verb, key, value] = line.split(/\s+/)
    if (verb === 'set' && key === 'web.password') {
      const password = line.split(/web\.password ?/)[1]
      if (!password) return 'ERR: use set web.password <new password>'
      if (utf8(password).length < 8 || utf8(password).length > 64) return 'ERR: password must be 8 to 64 bytes'
      radio.password = password
      endSession(true)
      return '> web.password updated'
    }
    if (verb === 'web.password' || verb === 'get' && key === 'web.password') return 'ERR: only over USB or Bluetooth'
    if (key === 'web.login') {
      if (verb === 'set') {
        if (!onOff(value)) return 'ERR: use 0, 1, on or off'
        if (onOff(value) === '1' && !radio.password) return 'ERR: set a web password first (demo)'
        if (onOff(value) === '1') endSession(true)
        else radio.login = false
        return `> web.login is now ${Number(radio.login)}`
      }
      return `> ${Number(radio.login)}`
    }
    if (key === 'web.enabled') return verb === 'set' ? 'ERR: the page stays on in this demo' : '> 1'
    if (verb === 'get' && key === 'web.status') return '> web=on http://192.168.1.50 browsers=1 free=146816 block=110580 lowest=107000'
    return null
  }
  function endSession(login) {
    radio.login = login
    after(300, () => { radio.session = false; radio.socket?.drop(4003) })
  }
  function gpsCommand([key, value]) {
    const {gps} = radio, mode = gps.period ? `periodic (${gps.period}s)` : 'continuous'
    if (!key) return gps.on ? `> on, waiting, 7 sats 3m ago, ${mode}` : `> off, ${mode}`
    if (key === 'on' || key === 'off') gps.on = key === 'on'
    else if (key === 'fix') return '> Fix 3m ago (7 sat): 52.090000, 5.120000'
    else if (key === 'once') return 'OK - waking gps'
    else if (key === 'period' || key === 'firstfix') {
      if (!value) return gps[key] ? `> ${gps[key]}` : `> 0 (${key === 'period' ? 'continuous' : 'no limit'})`
      gps[key] = Number(value)
    } else return 'Unknown command'
    return 'OK'
  }
  const VERSION = 'v1.19.0.1-web-demo'
  function cli(line) {
    const [verb, key = '', ...rest] = line.split(' '), value = rest.join(' '), {settings} = radio, web = webCommand(line.trim())
    if (web) return web
    if (verb === 'filter') return radio.filter.command(line)
    if (verb === 'gps') return gpsCommand(line.split(/\s+/).slice(1))
    if (verb === 'tempradio') {
      if (key === 'off') { radio.temp = null; return 'OK' }
      const [freq, bw, sf, cr, mins] = key.split(',').map(Number)
      if (!(freq >= 150 && freq <= 2500 && bw >= 7 && bw <= 500 && sf >= 5 && sf <= 12 && cr >= 5 && cr <= 8 && mins >= 1 && mins <= 10080)) return 'Error, invalid params'
      radio.temp = {text:`${freq},${bw},${sf},${cr}`, until:Date.now() + mins * 60000}
      return `OK - temp params for ${mins} mins`
    }
    if (line === 'get tempradio') {
      const left = radio.temp && Math.ceil((radio.temp.until - Date.now()) / 60000)
      return left > 0 ? `> ${radio.temp.text} ${left}` : '> off'
    }
    if (key === 'adc.multiplier' && verb === 'get') return `> ${radio.multiplier.toFixed(3)}`
    if (key === 'adc.multiplier' && verb === 'set') {
      if (!(value >= 0 && value <= 10)) return 'Error, must be from 0 to 10'
      const before = radio.multiplier
      radio.multiplier = Number(value) || 4.9
      radio.battery = Math.round(radio.battery * radio.multiplier / before)
      return Number(value) ? `OK - multiplier set to ${radio.multiplier.toFixed(3)}` : 'OK - using default board multiplier'
    }
    if (['agc.reset.interval', 'txdelay', 'direct.txdelay'].includes(key)) return 'Error: unsupported'
    const freq = read32(radio.params) / 1000, bw = read32(radio.params, 4) / 1000, [sf, cr] = radio.params.subarray(8)
    if (verb === 'set') {
      if (key === 'radio') {
        const [f, b, s, c] = value.split(',').map(Number)
        if (!(f >= 150 && f <= 2500 && b >= 7 && b <= 500 && s >= 5 && s <= 12 && c >= 5 && c <= 8)) return 'Error, invalid radio params'
        radio.params = pack('IIBB', f * 1000, b * 1000, s, c)
        radio.temp = null
        return 'OK - reboot to apply'
      }
      if (key === 'path.hash.mode') { if (!/^[012]$/.test(value)) return 'Error, must be 0,1, or 2'; radio.pathMode = Number(value); return 'OK' }
      if (key === 'name' && value && utf8(value).length <= 31) { radio.name = utf8(value); return 'OK' }
      if (key === 'tx') { if (!(value >= -9 && value <= 22)) return 'Error, must be -9 to 22'; radio.power = Number(value); return 'OK' }
      if (key === 'ble.enabled') {
        if (!onOff(value)) return 'Error: use set ble.enabled 0|1'
        settings[key] = onOff(value)
        return `> ble.enabled is now ${settings[key]}`
      }
      if (key === 'ntp.server') { settings[key] = value === 'none' ? 'pool.ntp.org' : value; return `> ntp.server is now ${settings[key]}` }
      if (key === 'ntp' || key === 'snmp') {
        if (value !== 'on' && value !== 'off') return `Error: use set ${key} on|off`
        settings[key] = value
        return `> ${key} is now ${value}`
      }
      if (key === 'wifi.pwd') return '> wifi.pwd updated (reboot to apply)'
      if (key === 'wifi.clear') return '> wifi config cleared (reboot to apply)'
      if (key === 'wifi.ssid') { settings[key] = value; return `> wifi.ssid is now ${value} (set wifi.pwd too, then reboot)` }
      if (key === 'pin') return `> pin is now ${/^\d+$/.test(value) ? value.padStart(6, '0') : '000000'}`
      if (key === 'snmp.community') return '> snmp.community updated'
      if ((key === 'af' || key === 'dutycycle') && value) {
        const auto = value === 'auto', af = auto ? 9 : key === 'af' ? Number(value) : 100 / parseFloat(value) - 1
        settings.af = String(Number(af.toFixed(4)))
        settings.dutycycle = `${(100 / (af + 1)).toFixed(1)}% (${auto ? 'auto' : 'manual'})`
        radio.tuning = join(radio.tuning.subarray(0, 4), pack('I', af * 1000))
        return 'OK'
      }
      if (key in settings && value) { settings[key] = value; return key === 'radio.fem.rxgain' ? `OK - LoRa FEM RX gain ${value}` : 'OK' }
      return 'Unknown command'
    }
    if (verb === 'get' && (key === 'ui.auto_off_delay' || key === 'ui.backlight_delay')) {
      const delay = Number(settings[key])
      return delay >= 0 ? `> ${delay} seconds` : delay === -1 ? '> always on (-1)' : '> disabled (<-1)'
    }
    if (verb === 'get' && key in settings) return '> ' + settings[key]
    if (verb === 'ota' && key === 'branch' && value) {
      if (!['stable', 'dev', 'default'].includes(value)) return 'Error: use ota branch stable|dev|default'
      radio.ota = value === 'default' ? '' : value
      return `> OTA channel is now ${radio.ota || 'stable'}`
    }
    if (line === 'clock mesh on' || line === 'clock mesh off') { radio.meshClock = value; return 'OK' }
    const clock = new Date().toISOString()
    return {
      ver:`${VERSION} (Build: demo)`, board:'Demo', 'get name':'> ' + decoder.decode(radio.name), 'get tx':`> ${radio.power}`, 'get freq':`> ${freq}`,
      'get radio':`> ${freq},${bw},${sf},${cr}`, 'get mac':'> wifi 02:00:00:00:00:01, ble 02:00:00:00:00:02', 'get wifi.status':'> connected',
      'get wifi.ip':'> 192.168.1.50', 'get path.hash.mode':`> ${radio.pathMode}`, 'get snmp.status':'> off', 'get wifi.pwd':'> demo-wifi', 'get snmp.community':'> demo',
      ota:'> ota [ check | update | status | branch [stable|dev|default] ]', 'ota status':'> idle', 'ota check':'> up to date', 'ota update':'> up to date',
      'ota branch':`> ${radio.ota || 'stable'}${radio.ota ? '' : ' (build default)'}`, 'get ntp.status':settings.ntp === 'on' ? '> synced 65s ago, step +3s' : '> off',
      'clock mesh':`> ${radio.meshClock === 'on' ? 'on, waiting, src 2/5 w300s t360m, last never' : 'off'}, now ${clock.slice(11, 16)} ${clock.slice(8, 10)}/${clock.slice(5, 7)}/${clock.slice(0, 4)} UTC`,
    }[line] || 'Unknown command'
  }
  function localCli(data) {
    let line = decoder.decode(data).trimStart(), tag = ''
    if (line[2] === '|') { tag = line.slice(0, 3); line = line.slice(3) }
    if (['reboot', 'shutdown', 'poweroff'].includes(line)) { after(300, restart); return [] }
    return [join(29, utf8(tag + cli(line)))]
  }

  // ── Commands of the companion protocol ────────────────────────────────────────────────────────
  const KNOWN = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19, 20, 21, 22, 23, 24, 26, 27, 29, 30, 31, 32,
    36, 37, 38, 39, 40, 41, 42, 43, 50, 51, 52, 54, 55, 56, 57, 58, 59, 60, 61, 63, 64, 66])
  function command(data) {
    const code = data[0], arg = data.subarray(1), size = arg.length, {people} = radio
    if (code === 66 && size >= 2) return localCli(arg)
    if (code === 22 && size === 1) return [join(pack('BBBBI', 13, 27, 175, radio.slots.length, radio.pin), padded(utf8('31 Dec 2026'), 12),
      padded(utf8('Demo'), 40), padded(utf8(VERSION), 20), radio.repeat, radio.pathMode)]
    if (code === 1) measured = false
    if (code === 1 && size >= 7) return [join(pack('BBbB', 5, 1, radio.power, 22), radio.key, radio.location, radio.multi, radio.policy, radio.telemetry, radio.manual, radio.params, radio.name)]
    if (code === 4) {
      const rows = [...people].filter(([key]) => !radio.hiddenSlots.has(key)).map(([, row]) => join(3, row))
      return [pack('BI', 2, rows.length), ...rows, pack('BI', 4, seconds())]
    }
    if (code === 10) return [radio.history[radio.read] ? radio.history[radio.read++] : pack('B', 10)]
    if (code === 55 && (size === 6 || size === 10) && (arg[0] === 0x80 || arg[0] === 0x81)) {
      nearby.forEach(([key, kind, inbound, outbound], i) => {
        if (arg[1] & 1 << kind) after(300 + i * 400, () => send(join(pack('BbbBBb', 0x8e, inbound, -72 - i * 9, 0, 0x90 | kind, outbound), arg.subarray(2, 6), arg[0] & 1 ? key.subarray(0, 8) : key)))
      })
      return [OK]
    }
    if ([26, 27, 29, 50, 57].includes(code) || code === 39 && size === 35) {
      const key = code === 39 ? arg.slice(3) : arg.slice(0, 32), id = hex(key), remote = radio.remotes.get(id)
      if (code === 57 && !people.has(id)) {
        radio.hiddenSlots.add(id)
        people.set(id, join(key, fill(0, 111), pack('I', seconds())))
      }
      if (!people.has(id) || !remote && code !== 57) return [MISSING]
      if (code === 29) { remote.role = null; return [OK] }
      const tag = code === 26 ? read32(key) : ++radio.sequence, response = remote?.response(code, key, arg.slice(32), tag)
      if (response) after(700, () => send(response))
      return [pack('BBII', 6, Number(people.get(id)[34] === 255), tag, 3000)]
    }
    if (code === 36 && data.length > 10) return trace(data)
    if (code === 52 && size >= 33 && !arg[0]) {
      const key = arg.slice(1, 33), remote = radio.remotes.get(hex(key)), row = people.get(hex(key))
      if (!row) return [MISSING]
      const width = 1 + (radio.pathSize === 255 ? radio.pathMode : radio.pathSize), hop = HILL.subarray(0, width), path = same(key, HILL) ? pack('B', width - 1 << 6) : join(width - 1 << 6 | 1, hop)
      if (!remote || remote.role !== null) after(900, () => send(join(0x8d, 0, key.subarray(0, 6), path, path)))
      return [pack('BBII', 6, 1, ++radio.sequence, 3000)]
    }
    if (code === 2 && data.length >= 14) {
      const id = [...people.keys()].find(key => key.startsWith(hex(data.subarray(7, 13)))), row = people.get(id)
      if (!row) return [MISSING]
      const key = row.slice(0, 32)
      if (data[1] === 1) {
        const remote = radio.remotes.get(id)
        if (remote?.role !== 3) return [INVALID]
        const line = decoder.decode(data.subarray(13)), tag = line[2] === '|' ? line.slice(0, 3) : '', reply = remote.cli(line.slice(tag.length))
        if (reply) after(700, () => { store(message(key, tag + reply, {path:255, kind:1})); send(WAITING) })
        return [pack('BBII', 6, 0, 0, 3000)]
      }
      const ack = ++radio.sequence, body = data.slice()
      echoes(body, row)
      after(900, () => send(pack('BII', 130, ack, 900)))
      if (row[32] === 1) after(4000, () => whisper(key, pick(words.answers)))
      return [pack('BBII', 6, Number(row[34] === 255), ack, 3000)]
    }
    if (code === 3 && data.length >= 7 && data[2] < radio.slots.length) {
      echoes(data.slice())
      after(6000, () => say(data[2], pick(['Anouk', 'Joris', 'Mila']), pick(words.answers)))
      return [OK]
    }
    if (code === 5) return [pack('BI', 9, seconds() + radio.clock)]
    if (code === 39 && size === 3) return [join(139, 0, radio.key.subarray(0, 6), unhex('00740187006700d2016869'))]
    if (code === 56) {
      if (size === 1 && arg[0] === 0) return [pack('BBHIHB', 24, 0, radio.battery, uptime(), 0, 0)]
      if (size === 1 && arg[0] === 1) return [pack('BBhbbII', 24, 1, -117, -78, 38, 218, 7912)]
      if (size === 1 && arg[0] === 2) return [pack('BBIIIIIII', 24, 2, 6400, 170, 90, 80, 5200, 1200, 4)]
      if (size === 2 && arg[0] === 209) { measured = arg[1] === 7; return [pack('BBBBI', 24, 209, 1, arg[1] & 7, clock())] }
      return [size === 5 && arg[0] === 208 ? keptSamples(read32(arg, 1)) : INVALID]
    }
    if (code === 43) return [join(23, radio.tuning)]
    if (code === 40) return [join(21, utf8(Object.entries(radio.variables).map(pair => pair.join(':')).join()))]
    if (code === 42 && size === 33) {
      const row = radio.adverts.get(hex(arg.subarray(1)))
      if (!row || row[34] === 255) return [MISSING]
      return [join(pack('BIB', 22, seconds() - 300, row[34]), row.subarray(35, 35 + (row[34] & 63) * (1 + (row[34] >> 6))))]
    }
    if (code === 59) return [join(25, radio.auto)]
    if (code === 60) return [pack('BIIIIII', 26, 433000, 433000, 869495, 869495, 918000, 918000)]
    if (code === 64) return [join(28, radio.scope)]
    if (code === 20) return [pack('BHII', 12, radio.battery, 112, 1024)]
    if (code === 31 && size === 1) return [arg[0] < radio.slots.length ? join(18, arg[0], radio.slots[arg[0]]) : MISSING]
    if (code === 23) return [join(14, radio.private)]
    const kept = arg.slice()
    if (code === 32 && size === 49 && arg[0] < radio.slots.length) {
      if (kept.subarray(1).some(Boolean) && (!kept.subarray(33).some(Boolean) || kept[32] || !kept[1])) return [INVALID]
      radio.slots[arg[0]] = kept.subarray(1)
    } else if (code === 24 && size === 64) {
      if (!kept.some(Boolean)) return [INVALID]
      Object.assign(radio, {private:kept, key:sha256(kept)})
    } else if ([13, 15, 16, 30].includes(code)) {
      const id = hex(arg), row = people.get(id)
      if (!row) return [MISSING]
      if (code === 30) return [join(3, row)]
      if (code === 13) { const changed = row.slice(); changed[34] = 255; people.set(id, changed) }
      if (code === 15) { people.delete(id); radio.hiddenSlots.delete(id) }
    } else if (code === 9 && (size === 143 || size === 147)) people.set(hex(kept.subarray(0, 32)), size === 147 ? kept : join(kept, pack('I', seconds())))
    else if (code === 8 && size >= 1 && size <= 31) radio.name = kept
    else if (code === 14 && size === 8) radio.location = kept
    else if (code === 38 && size >= 1 && size <= 4) {
      radio.manual = arg[0]
      if (size > 1) radio.telemetry = arg[1] & 63
      if (size > 2) radio.policy = arg[2]
      if (size > 3) radio.multi = arg[3]
    } else if (code === 21 && size === 8) radio.tuning = kept
    else if (code === 37 && size === 4) {
      const pin = read32(kept)
      if (pin && (pin < 100000 || pin > 999999)) return [INVALID]
      radio.pin = pin
    } else if (code === 41) {
      const [key, value] = decoder.decode(arg).split(':')
      if (!(key in radio.variables) || !/^\d+$/.test(value || '') || value > (key === 'gps' ? 1 : 86400)) return [INVALID]
      radio.variables[key] = value
    } else if (code === 58 && (size === 1 || size === 2)) radio.auto = size === 2 ? kept : join(kept, radio.auto.subarray(1))
    else if (code === 61 && size === 2 && !arg[0] && arg[1] < 3) radio.pathMode = arg[1]
    else if (code === 61 && size === 2 && arg[0] === 1 && [0, 1, 2, 255].includes(arg[1])) radio.pathSize = arg[1]
    else if (code === 63 && (size === 0 || size === 47)) {
      if (size && (!arg[0] || arg[30])) return [INVALID]
      radio.scope = kept
    } else if (code === 54 && (size === 1 && arg[0] < 2 || size === 17 && !arg[0])) radio.override = kept
    else if (code === 19 || code === 51) { after(300, restart); return [] }
    else if (code === 11 && size === 11) {
      const freq = read32(kept), bw = read32(kept, 4), [sf, cr, repeat] = kept.subarray(8)
      if (repeat && ![433000, 869495, 918000].includes(freq)) return [INVALID]
      if (freq < 300000 || freq > 2500000 || bw < 7000 || bw > 500000 || sf < 5 || sf > 12 || cr < 5 || cr > 8) return [INVALID]
      Object.assign(radio, {params:kept.subarray(0, 10), repeat, temp:null})
    } else if (code === 12 && size === 1) radio.power = arg[0] << 24 >> 24
    else if (code === 6 && size === 4) {
      if (read32(kept) < seconds() + radio.clock) return [INVALID]
      radio.clock = read32(kept) - seconds()
    } else if (code !== 7 || size !== 1 || arg[0] > 1) return [KNOWN.has(code) ? INVALID : UNSUPPORTED]
    return [OK]
  }

  // ── Traffic ───────────────────────────────────────────────────────────────────────────────────
  for (const [slot, body, ago] of [[0, 'Joris: ' + words.chat[1][1], 3000], [0, 'Mila: ' + words.chat[2][1], 2900], [1, 'Sven: ' + words.chat[3][1], 1500],
    [1, `${words.spammer}: ${words.spam[0]}`, 900], [0, 'Anouk: ' + words.chat[4][1], 600]]) store(message(slot, body, {path:0x42, time:seconds() - ago}))
  store(message(keyOf('Anouk'), words.hello, {path:0x42, time:seconds() - 500}))
  let turn = 0
  function traffic() {
    if (radio.socket) {
      turn++
      if (turn % 3 === 0) say(1, words.spammer, pick(words.spam), [TOWER, HARBOUR])
      else { const [who, what] = words.chat[turn % words.chat.length]; say(turn % 2, who, what, turn % 4 ? [HILL] : [HARBOUR, HILL]) }
      after(1500, () => heard(pick([0, 1, 2, 8]), route([pick([HILL, HARBOUR])]), join(TOWER[0], keyOf('Anouk')[0], random(18))))
      if (turn % 2 === 0) after(3000, () => advert(...pick([['Polder', 2, [52.0, 5.05]], ['Kerkplein', 2, [52.11, 5.13]], ['Heuvel', 2, [52.14, 5.2]]]), [HILL]))
      if (turn === 2) {
        radio.adverts.set(hex(newcomer.subarray(0, 32)), newcomer)
        send(join(138, newcomer))
      }
    }
    setTimeout(traffic, 8000)
  }
  setTimeout(traffic, 5000)

  // ── What the page talks to ────────────────────────────────────────────────────────────────────
  class DemoSocket {
    static CONNECTING = 0
    static OPEN = 1
    static CLOSING = 2
    static CLOSED = 3
    readyState = 0
    bufferedAmount = 0
    constructor() {
      setTimeout(() => {
        if (this.readyState !== 0) return
        radio.socket?.drop()
        radio.socket = this
        Object.assign(radio, {override:pack('B', 0), pathSize:255})
        this.readyState = 1
        this.onopen?.({})
      }, 60)
    }
    deliver(frame) { setTimeout(() => { if (this.readyState === 1) this.onmessage?.({data:frame.slice().buffer}) }, 0) }
    send(data) {
      const bytes = new Uint8Array(data instanceof ArrayBuffer ? data.slice(0) : data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength))
      setTimeout(() => { if (this.readyState === 1) for (const frame of command(bytes)) this.deliver(frame) }, 15)
    }
    drop(code = 1006) {
      if (this.readyState === 3) return
      this.readyState = 3
      if (radio.socket === this) radio.socket = null
      setTimeout(() => this.onclose?.({code}), 0)
    }
    close() { this.drop(1000) }
  }
  replace('WebSocket', DemoSocket)

  const network = window.fetch.bind(window)
  replace('fetch', async (address, options = {}) => {
    const url = String(address)
    // The filter templates are files of the toolbox itself.
    if (!url.startsWith('/api/')) return network(address, options)
    await new Promise(resolve => setTimeout(resolve, 40))
    if (Date.now() < radio.down) throw new TypeError('The demo radio is restarting')
    const reply = (status, fields) => new Response(JSON.stringify({ok:status === 200, ...fields}), {status, headers:{'Content-Type':'application/json'}})
    if (url === '/api/login') {
      if (radio.login && new URLSearchParams(options.body).get('password') !== radio.password) return reply(401, {error:'bad_password'})
      radio.session = true
      return reply(200)
    }
    if (url === '/api/logout') { radio.session = false; return reply(200) }
    if (!radio.session) return reply(401, {error:'unauthorized', login:radio.login})
    if (url === '/api/session') return reply(200, {ws_port:8765, ws_path:'/companion', fw:VERSION, node:decoder.decode(radio.name), login:radio.login})
    if (url === '/api/ws-ticket') return reply(200, {ticket:'demo', ttl_s:30})
    return reply(404, {error:'not_found'})
  })
})()
