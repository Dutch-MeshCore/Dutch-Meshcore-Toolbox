// Reading a filter file somebody hands you: every format the toolbox writes, and what had to be left out.
import { describe, it, expect } from 'vitest'
import { readFilterFile } from '../lib/config/filterFile'
import { defaultFilterSettings, serializeFilterSettings } from '../lib/config/filterCommands'
import { planTemplate, serializeFilterTemplate } from '../lib/config/filterTemplates'

const rule = (pattern: string) => ({ pattern, secs: 0, prob: 100 })
const file = (settings: object, over: object = {}) => JSON.stringify({ type: 'dmc-filter-template', version: 1, settings: { enabled: true, ...settings }, ...over })
const dropped = (settings: object) => readFilterFile(file(settings)).dropped

function settings() {
  const s = defaultFilterSettings()
  s.enabled = true
  s.senders = [rule('Bot*')]
  return s
}

describe('the formats readFilterFile takes', () => {
  it('reads a file of the command generator, and names it after the file', () => {
    const r = readFilterFile(serializeFilterSettings(settings()), 'dmc-filter.json')
    expect(r.error).toBeNull()
    expect(r.dropped).toEqual([])
    expect(r.template).toMatchObject({ id: 'dmc-filter', name: 'dmc-filter', author: '', minFirmware: '' })
    expect(planTemplate(r.template!).send).toEqual(['filter sender add Bot*', 'filter on'])
  })

  it('reads a template and keeps its name, description, author, firmware and tags', () => {
    const meta = { id: 'my-hill', name: { en: 'Hill', nl: 'Heuvel' }, description: 'High up', author: 'PA1XYZ', minFirmware: 'v1.19.0.1', tags: ['hill'] }
    const r = readFilterFile(serializeFilterTemplate(meta, settings()), 'other.json')
    expect(r.template).toMatchObject(meta)
    expect(r.dropped).toEqual([])
  })

  it('fills in metadata that is missing or not usable', () => {
    const r = readFilterFile(file({}, { name: 7, tags: 'x', description: '' }), 'my file.json')
    expect(r.error).toBeNull()
    expect(r.template).toMatchObject({ id: 'my-file', name: 'my file', description: '', tags: [] })
  })

  it('reads bare settings and the filter part of a USB Setup backup', () => {
    expect(readFilterFile(JSON.stringify(settings())).template!.settings.senders).toEqual([rule('Bot*')])
    expect(readFilterFile(JSON.stringify({ vars: {}, filter: settings() })).template!.settings.senders).toEqual([rule('Bot*')])
  })

  it('tells what is wrong with a file it cannot read', () => {
    expect(readFilterFile('{nope').error).toBe('json')
    expect(readFilterFile('{"foo":1}').error).toBe('empty')
    expect(readFilterFile('[]').error).toBe('empty')
    expect(readFilterFile(file({}, { version: 2 })).error).toBe('newer')
  })
})

describe('what readFilterFile leaves out', () => {
  it('reports every rule after the eighth', () => {
    expect(dropped({ texts: Array.from({ length: 10 }, (_, i) => rule(`spam${i}`)) })).toEqual([
      { field: 'texts', entry: 'spam8', reason: 'full', max: 8 },
      { field: 'texts', entry: 'spam9', reason: 'full', max: 8 },
    ])
  })

  it('reports a pattern with a space, one that is too long and one that is there twice', () => {
    expect(dropped({ senders: [rule('Jan Bot'), rule('x'.repeat(49)), rule('a'), rule('a')] })).toEqual([
      { field: 'senders', entry: 'Jan Bot', reason: 'space' },
      { field: 'senders', entry: 'x'.repeat(49), reason: 'long', max: 48 },
      { field: 'senders', entry: 'a', reason: 'double' },
    ])
  })

  it('reports a channel without #, a private channel without its key and bad hex', () => {
    expect(dropped({ channels: ['bots', '#ok', 'Public'], watch: ['ops'], paths: ['ABC', 'ab'], forgedHops: ['1'], keyRules: [{ prefix: 'AB', secs: 0 }], whitelist: ['nl', '5a'] })).toEqual([
      { field: 'channels', entry: 'bots', reason: 'channel' },
      { field: 'whitelist', entry: 'nl', reason: 'channel' },
      { field: 'paths', entry: 'ABC', reason: 'hex' },
      { field: 'watch', entry: 'ops', reason: 'key' },
      { field: 'keyRules', entry: 'AB', reason: 'hex' },
      { field: 'forgedHops', entry: '1', reason: 'hex' },
    ])
  })

  it('reports an exception the radio has no room for', () => {
    expect(dropped({ allows: [{ sender: 'AVeryLongSenderName', channel: '#nl' }, { sender: 'PA1XYZ' }] })).toEqual([
      { field: 'allows', entry: 'AVeryLongSenderName@#nl', reason: 'long', max: 15 },
    ])
  })

  it('reports a setting it does not know and keeps the rest', () => {
    const r = readFilterFile(file({ somethingNew: true, malformed: true }))
    expect(r.dropped).toEqual([{ field: 'somethingNew', entry: 'true', reason: 'unknown' }])
    expect(r.template!.settings.malformed).toBe(true)
  })

  it('reports a value outside its range, also inside a list or group', () => {
    expect(dropped({ ageMins: 99999, malformed: 'on', perType: [null, { hops: 99 }], flow: { acl: 40 } })).toEqual([
      { field: 'ageMins', entry: '99999', reason: 'value', used: '10080' },
      { field: 'malformed', entry: 'on', reason: 'value', used: 'false' },
      { field: 'perType.1.hops', entry: '99', reason: 'value', used: '64' },
      { field: 'flow.acl', entry: '40', reason: 'value', used: '16' },
    ])
  })

  // `filter echo` of a companion: left out of templates, but a backup of your own radio may have it.
  it('knows the echo time of a companion, and says so when it is out of range', () => {
    expect(readFilterFile(JSON.stringify({ enabled: true, echoMins: 30 }))).toMatchObject({ dropped: [], template: { settings: { echoMins: 30 } } })
    expect(readFilterFile(JSON.stringify({ enabled: true, echoMins: 'x' })).dropped).toMatchObject([{ field: 'echoMins', reason: 'value' }])
  })

  it('reports nothing for what the toolbox itself writes', () => {
    const s = settings()
    s.channels = ['#a', 'Public']; s.hashOnly = ['#a']; s.paths = ['A1B2']; s.snrMin = -7.5
    s.allows = [{ sender: 'PA1XYZ', channel: '' }]; s.forgedHops = ['011E']; s.clipped = ['texts']
    expect(readFilterFile(serializeFilterSettings(s)).dropped).toEqual([])
    expect(readFilterFile('{"enabled":true,"channels":["#bot (23 hash)"],"paths":["a1","A1"]}').dropped).toEqual([])
  })

  it('reports nothing for the ready-made templates', () => {
    const files = import.meta.glob(['../../public/filter-templates/**/*.json', '!**/index.json', '!**/schema.json'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>
    expect(Object.keys(files).length).toBeGreaterThan(10)
    for (const [name, text] of Object.entries(files)) expect(readFilterFile(text), name).toMatchObject({ error: null, dropped: [] })
  })
})
