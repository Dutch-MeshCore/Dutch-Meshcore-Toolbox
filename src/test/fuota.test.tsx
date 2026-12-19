// MeshCore FUOTA (third-party): the live image list, the checks before a DFU zip is flashed,
// and the page that keeps it apart from the DMC firmware lists.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import * as zip from '@zip.js/zip.js'
import { LangProvider } from '../hooks/useLang'
import FuotaPage from '../pages/FuotaPage'
import {
  FUOTA_LIST_URL, checkFuotaZip, fuotaZipUrl, isFuotaVersion, parseFuotaList, sha256Hex,
} from '../lib/fuota'

const SHA = 'a'.repeat(64)

function image(over: Record<string, unknown> = {}) {
  return {
    board: 'faketec', name: 'FakeTec', softdevice: '6.1.1', measured: false,
    version: '1.19.0-fuota6', tag: 'v1.19.0-fuota6', package: 'seed', test: false,
    file: 'meshcore-fuota-1.19.0-b6-seed-faketec-s140-6.1.1-ota.zip', sha256: SHA,
    uf2: 'https://github.com/marcelverdult/meshcore_fuota/releases/download/v1.19.0-fuota6/meshcore-fuota-1.19.0-b6-seed-faketec-s140-6.1.1.uf2',
    ...over,
  }
}

const LIST = {
  releases: { 'v1.19.0-fuota6': 'x', 'v1.18.0-fuota5': 'y' },
  images: [
    image(),
    image({ board: 'xiao', name: 'Seeed XIAO nRF52', softdevice: '7.3.0', file: 'x-7.3.0-ota.zip' }),
    image({ board: 'rak4631', name: 'RAK4631', file: 'r-ota.zip' }),
    image({ board: 'base_one', package: 'base' }),
    image({ board: 'test_one', test: true }),
    image({ board: 'old_one', tag: 'v1.18.0-fuota5' }),
    image({ board: 'unlisted', tag: 'v9.9.9' }),
    image({ board: 'odd_sd', softdevice: '5.0.0' }),
    image({ board: 'traversal', file: '../evil.zip' }),
    image({ board: 'other_host', file: 'https://example.com/x.zip' }),
    image({ board: 'bad_sha', sha256: 'xyz' }),
    image({ board: 'Bad Board' }),
    image({ board: 'foreign_uf2', uf2: 'https://example.com/a.uf2' }),
  ],
}

describe('parseFuotaList', () => {
  const imgs = parseFuotaList(LIST)
  const boards = imgs.map(i => i.board)

  it('offers only current seed images with a known SoftDevice and a plain zip name', () => {
    expect(boards).toEqual(['faketec', 'foreign_uf2', 'rak4631', 'xiao'])
  })

  it('never offers the deprecated release', () => {
    expect(parseFuotaList({ releases: { 'v1.18.0-fuota5': '' }, images: [image({ tag: 'v1.18.0-fuota5' })] })).toEqual([])
  })

  it('marks only the boards with a bench-tested OTA update, per the release notes', () => {
    expect(imgs.find(i => i.board === 'faketec')!.otaTested).toBe(true)
    expect(imgs.find(i => i.board === 'rak4631')!.otaTested).toBe(false)
    expect(imgs.find(i => i.board === 'xiao')!.otaTested).toBe(false)
  })

  it('keeps a UF2 link only when it is a release download of the project', () => {
    expect(imgs.find(i => i.board === 'faketec')!.uf2).toMatch(/^https:\/\/github\.com\/marcelverdult\/meshcore_fuota\/releases\/download\//)
    expect(imgs.find(i => i.board === 'foreign_uf2')!.uf2).toBeUndefined()
  })

  it('serves the zip next to the list', () => {
    expect(fuotaZipUrl(imgs[0])).toBe('https://marcelverdult.github.io/meshcore_fuota/firmware/meshcore-fuota-1.19.0-b6-seed-faketec-s140-6.1.1-ota.zip')
  })

  it('survives junk', () => {
    expect(parseFuotaList(null)).toEqual([])
    expect(parseFuotaList({ images: 'x' })).toEqual([])
    expect(parseFuotaList({ releases: {}, images: [1, null] })).toEqual([])
  })
})

async function makeZip(manifest: unknown): Promise<ArrayBuffer> {
  const writer = new zip.ZipWriter(new zip.BlobWriter('application/zip'), { useWebWorkers: false })
  await writer.add('manifest.json', new zip.TextReader(JSON.stringify(manifest)))
  await writer.add('seed.bin', new zip.Uint8ArrayReader(new Uint8Array([1, 2, 3])))
  await writer.add('seed.dat', new zip.Uint8ArrayReader(new Uint8Array([4])))
  const blob = await writer.close()
  return blob.arrayBuffer()
}

const app = (sd: number[]) => ({
  application: { bin_file: 'seed.bin', dat_file: 'seed.dat', init_packet_data: { softdevice_req: sd } },
})

describe('checkFuotaZip', () => {
  it('accepts an application-only package for the right SoftDevice', async () => {
    const data = await makeZip({ manifest: { ...app([0xb6]), dfu_version: 0.5 } })
    expect(await checkFuotaZip(data, { sha256: await sha256Hex(data), softdevice: '6.1.1' })).toBeNull()
  })

  it('refuses a download whose SHA-256 differs from the list', async () => {
    const data = await makeZip({ manifest: app([0xb6]) })
    expect(await checkFuotaZip(data, { sha256: SHA, softdevice: '6.1.1' })).toBe('sha256')
  })

  it('refuses a package with a bootloader or SoftDevice', async () => {
    const data = await makeZip({ manifest: { ...app([0xb6]), softdevice_bootloader: { bin_file: 'sd.bin' } } })
    expect(await checkFuotaZip(data, { sha256: await sha256Hex(data), softdevice: '6.1.1' })).toBe('not_app_only')
  })

  it('refuses a package built for another SoftDevice', async () => {
    const data = await makeZip({ manifest: app([0x0123]) })
    expect(await checkFuotaZip(data, { sha256: await sha256Hex(data), softdevice: '6.1.1' })).toBe('softdevice')
  })

  it('refuses something that is not a DFU package', async () => {
    const data = new TextEncoder().encode('not a zip').buffer as ArrayBuffer
    expect(await checkFuotaZip(data, { sha256: await sha256Hex(data), softdevice: '6.1.1' })).toBe('manifest')
  })
})

describe('isFuotaVersion', () => {
  it('tells FUOTA from DMC and stock firmware', () => {
    expect(isFuotaVersion('v1.19.0-fuota6 (Build: 17-Dec-2026)')).toBe(true)
    expect(isFuotaVersion('v1.19.0.1-dev (Build: 18-Dec-2026)')).toBe(false)
    expect(isFuotaVersion('')).toBe(false)
  })
})

describe('FuotaPage', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('loads the live list and only enables flashing once the SoftDevice is confirmed', async () => {
    const fetchMock = vi.fn(async (_url: string) => new Response(JSON.stringify(LIST), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('navigator', { ...navigator, serial: {} })
    render(<MemoryRouter><LangProvider><FuotaPage /></LangProvider></MemoryRouter>)

    expect(fetchMock.mock.calls[0][0]).toBe(FUOTA_LIST_URL)
    const select = await screen.findByLabelText('Board')
    expect(screen.getByText('Not DMC firmware')).toBeInTheDocument()
    fireEvent.change(select, { target: { value: 'xiao' } })

    const flash = screen.getByRole('button', { name: /Flash over USB/ })
    expect(flash).toBeDisabled()
    expect(screen.getByText(/It must say S140 7\.3\.0/)).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText(/SoftDevice S140 7\.3\.0/))
    expect(flash).toBeEnabled()
    expect(screen.getByRole('link', { name: /UF2 file/ })).toHaveAttribute('href', expect.stringMatching(/releases\/download/))
    expect(screen.getByRole('link', { name: 'Telegram thread' })).toHaveAttribute('href', 'https://t.me/meshcorede/37922')
    expect(screen.getByRole('link', { name: 'GitHub issue' })).toHaveAttribute('href', 'https://github.com/marcelverdult/meshcore_fuota/issues')
    expect(screen.queryByText(/bench-tested\)/)).toBeNull()
  })
})
