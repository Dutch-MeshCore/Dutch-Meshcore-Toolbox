import { describe, it, expect } from 'vitest'
import {
  buildJob, channelSecret, channelId, describeKey, fromHex, toHex, parseSeed, seedFileContent,
  validateJob, verifyAck, ackSecret, jobExpiry, loadLastCounter, storeLastCounter,
  companionSendFrame, parseCompanionReply, FLEET_TEXT_MAX,
} from '../lib/fleet/fleetJob'

// Produced by the firmware repo's tools/dmc_fleet.py (build_job, channel_id, ack_secret,
// verify_ack) with the seed 01..20. The browser must sign byte-identical jobs.
const SEED = fromHex('0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20')!
const VECTORS = [
  {
    channel: '#my-fleet', counter: 1, target: '*', script: 'get flood.max', ack: 'none' as const,
    done: false, strict: false, expires: 0, runAt: 0, channelId: 'e509780d227af547',
    blob: '010079b5562e010000000000000000000000012a67657420666c6f6f642e6d6178c6e766ec5396bb0d8c7c6558b6333f603d6375a6efada612d157b62a23b5c553a9bdb0c626ee8d6fa30a7bdd5b8e8a653f8f17e7b0c5ebbf2befcc27d1dca00e',
  },
  {
    channel: '#my-fleet', counter: 7, target: 'nl-ut +solar !test', script: 'set flood.max 48;set dc.gate on',
    ack: 'errors' as const, done: true, strict: true, expires: 1765000000, runAt: 1764990000, channelId: 'e509780d227af547',
    blob: '010d79b5562e0700000040c33369309c3369126e6c2d7574202b736f6c617220217465737473657420666c6f6f642e6d61782034383b7365742064632e67617465206f6ee676e2a2ba40f623b607383d1e16f08da0e4857cc6f9bfee59ab2d354ad53b4a01d71dc3f1666a856c8c7059272b00d16f73cd60773668c1bdebb4505b667403',
  },
  {
    channel: '8b3387e9c5cdea6ac9e5edbaa115cd72', counter: 42, target: '@a1b2c3', script: 'reboot', ack: 'all' as const,
    done: false, strict: false, expires: 1765000000, runAt: 0, channelId: '1155f1870f917786',
    blob: '010279b5562e2a00000040c333690000000007406131623263337265626f6f74a080bfb51b2b71f54e8322144692a19b70cbc6920785daff2316b70a74d6d0140d03bd6c7aeeee9ef08a24eb656f59c6406f2e5785a1649d13b3b5648186930a',
  },
  {
    channel: '8b3387e9c5cdea6ac9e5edbaa115cd728b3387e9c5cdea6ac9e5edbaa115cd72', counter: 3, target: '*', script: 'ver',
    ack: 'none' as const, done: false, strict: true, expires: 0, runAt: 0, channelId: '992087a992934ec6',
    blob: '010879b5562e030000000000000000000000012a7665726c166c3d52f69c09bf785365813f968d609f1c6b4f285f3c40560ea9e8a948375ac6cd0b6de4b7359cbb0e56080350fe7c7ea6e7c72a86e57918b33e0dbdb50b',
  },
]

describe('fleet keys', () => {
  it('derives the public key, base64 and key id like dmc_fleet.py pub', () => {
    expect(describeKey(SEED)).toEqual({
      pubHex: '79b5562e8fe654f94078b112e8a98ba7901f853ae695bed7e0e3910bad049664',
      pubBase64: 'ebVWLo/mVPlAeLES6KmLp5AfhTrmlb7X4OORC60ElmQ',
      keyId: '79b5562e',
    })
  })

  it('reads and writes the .key file format', () => {
    expect(seedFileContent(SEED)).toBe('0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20\n')
    expect(parseSeed(`  ${seedFileContent(SEED)}`)).toEqual(SEED)
    expect(parseSeed('0102')).toBeNull()
    expect(parseSeed('zz'.repeat(32))).toBeNull()
  })
})

describe('fleet channel', () => {
  it('accepts #name and 32/64 hex, like fleet channel', () => {
    expect(channelSecret('#')).toBeNull()
    expect(channelSecret('abcd')).toBeNull()
    expect(channelSecret('#my-fleet')?.length).toBe(16)
    expect(channelSecret('8b3387e9c5cdea6ac9e5edbaa115cd72')?.length).toBe(16)
  })

  it('treats a 32-byte secret with a zero upper half as its 16-byte form', () => {
    const short = channelSecret('8b3387e9c5cdea6ac9e5edbaa115cd72')!
    const padded = channelSecret('8b3387e9c5cdea6ac9e5edbaa115cd72' + '00'.repeat(16))!
    expect(toHex(channelId(padded))).toBe(toHex(channelId(short)))
  })
})

describe('fleet job signing', () => {
  it.each(VECTORS)('matches dmc_fleet.py for counter $counter', v => {
    const secret = channelSecret(v.channel)!
    expect(toHex(channelId(secret))).toBe(v.channelId)
    const blob = buildJob({
      seed: SEED, channel: secret, counter: v.counter, target: v.target, script: v.script,
      ack: v.ack, done: v.done, strict: v.strict, expires: v.expires, runAt: v.runAt,
    })
    expect(toHex(blob)).toBe(v.blob)
  })

  it('refuses what the tool or the node would refuse', () => {
    expect(validateJob('', 'ver', 1)).toBe('target_empty')
    expect(validateJob('*', '', 1)).toBe('script_empty')
    expect(validateJob('*', 'x'.repeat(FLEET_TEXT_MAX), 1)).toBe('too_long')
    expect(validateJob('*', 'x'.repeat(FLEET_TEXT_MAX - 1), 1)).toBeNull()
    expect(validateJob('*', 'ver', 0)).toBe('counter')
    expect(validateJob('*', 'ver', 2 ** 32)).toBe('counter')
    expect(validateJob('*', 'a;b;c;d;e;f;g;h;i', 1)).toBe('too_many_commands')
    expect(validateJob('*', 'set name Zoë', 1)).toBe('not_ascii')
    expect(() => buildJob({ seed: SEED, channel: channelSecret('#x')!, counter: 0, target: '*', script: 'ver' })).toThrow()
  })

  it('computes expiry like make_job', () => {
    expect(jobExpiry(1000, 0, 72)).toBe(1000 + 72 * 3600)
    expect(jobExpiry(1000, 5000, 1.5)).toBe(5000 + 5400)
    expect(jobExpiry(1000, 0, 0)).toBe(0)
  })
})

describe('fleet acks', () => {
  const nodePub = fromHex('0bbc346a57667c380120bd9c7fd7e51d2c5fdfea37cd2f5bf405b2c6bf6f2d78')!

  it('derives the same shared secret as ack_secret', () => {
    expect(toHex(ackSecret(SEED, nodePub))).toBe('e5f548898286954a7179a75c17c61e3386d756ae0aab490707d1a047ce548c7a')
  })

  it('accepts a genuine ack and rejects a changed one', () => {
    const line = 'Node A: #7 ok 0bbc34 1be7205b OK - flood.max 48'
    expect(verifyAck(SEED, nodePub, line)).toEqual({
      valid: true, reason: '', counter: '#7', status: 'ok', reply: 'OK - flood.max 48',
    })
    expect(verifyAck(SEED, nodePub, line.replace('48', '49')).valid).toBe(false)
    expect(verifyAck(SEED, nodePub, '#7 ok 0bbc34 1be7205b OK - flood.max 48').valid).toBe(true)
    expect(verifyAck(SEED, nodePub, '#7 ok ffffff 1be7205b OK').reason).toBe('node_mismatch')
    expect(verifyAck(SEED, nodePub, 'hello world').reason).toBe('not_ack')
  })
})

describe('fleet counters', () => {
  it('keeps the last counter per key id', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v) },
    } as unknown as Storage
    expect(loadLastCounter('79b5562e', storage)).toBe(0)
    storeLastCounter('79b5562e', 7, storage)
    expect(loadLastCounter('79b5562e', storage)).toBe(7)
    expect(loadLastCounter('00000000', storage)).toBe(0)
  })
})

describe('companion frames', () => {
  it('wraps a job as CMD_SEND_CHANNEL_DATA', () => {
    const frame = companionSendFrame(2, new Uint8Array([0xaa, 0xbb]))
    expect(toHex(frame)).toBe('3c0700' + '3e02ff' + 'd0ff' + 'aabb')
  })

  it('reads the companion answer', () => {
    expect(parseCompanionReply(new Uint8Array([0x3e, 0x01, 0x00, 0x00]))).toEqual({ ok: true })
    expect(parseCompanionReply(new Uint8Array([0x3e, 0x02, 0x00, 0x01, 0x06]))).toEqual({ ok: false, code: 6 })
    expect(parseCompanionReply(new Uint8Array([0x3e, 0x02, 0x00, 0x01]))).toBeNull()
    // an unrelated push frame first, then the OK
    expect(parseCompanionReply(new Uint8Array([0x3e, 0x01, 0x00, 0x83, 0x3e, 0x01, 0x00, 0x00]))).toEqual({ ok: true })
  })
})
