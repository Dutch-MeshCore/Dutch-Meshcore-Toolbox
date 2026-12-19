import { useRef, useState } from 'react'
import type { FlasherDevice, DeviceFirmware, FlasherConfig } from '../types'
import { getFirmwarePath, firmwareFetchUrl, FLASHER_BASE_URL } from '../utils/flasherUtils'

const delay = (ms: number) => new Promise(res => setTimeout(res, ms))

interface Esp32Transport {
  setRTS(v: boolean): Promise<void>
  disconnect(): Promise<void>
}

// Matches `pulseRts` + `transport.disconnect()` in the upstream flasher's flash.js.
// Each step is best-effort so a closed or half-open port never masks the real error.
async function releaseEsp32(transport: Esp32Transport) {
  try {
    await transport.setRTS(true)
    await delay(100)
    await transport.setRTS(false)
  } catch { /* port already gone */ }
  try {
    await transport.disconnect()
  } catch { /* port already closed */ }
}

export interface FlasherState {
  supported: boolean
  active: boolean
  percent: number
  log: string
  error: string
  dfuComplete: boolean
  nrfEraserPercent: number
  nrfEraserFlashing: boolean
}

export function useFlasher() {
  const supported = typeof navigator !== 'undefined' && 'serial' in navigator

  const [state, setState] = useState<FlasherState>({
    supported,
    active: false,
    percent: 0,
    log: '',
    error: '',
    dfuComplete: false,
    nrfEraserPercent: 0,
    nrfEraserFlashing: false,
  })

  const instanceRef = useRef<unknown>(null)
  const transportRef = useRef<unknown>(null)
  const portRef = useRef<SerialPort | null>(null)

  function appendLog(text: string) {
    setState(s => ({ ...s, log: s.log + text }))
  }

  async function firmwareBlob(
    file: { name: string; file?: File },
    config: FlasherConfig
  ): Promise<Blob> {
    if (file.file) return file.file

    // GitHub release downloads lack CORS headers; route them through the proxy
    // (no-op when none is configured or for already-CORS-friendly URLs).
    const url = firmwareFetchUrl(getFirmwarePath(file, config.staticPath, FLASHER_BASE_URL))
    const resp = await fetch(url)
    if (!resp.ok) throw new Error(`Firmware download ${resp.status}: ${resp.statusText}`)
    return resp.blob()
  }

  async function blobToBinaryString(blob: Blob): Promise<string> {
    return new Promise<string>((res, rej) => {
      const fr = new FileReader()
      fr.onload = () => res(fr.result as string)
      fr.onerror = rej
      fr.readAsBinaryString(blob)
    })
  }

  /** Web Serial DFU of an nRF52 zip to the bootloader port (asked for when none is open). */
  async function nrfDfu(blob: Blob) {
    // @ts-ignore – dfu.js has no TS types
    const { Dfu } = await import('../lib/flasher/dfu.js')
    if (!portRef.current) {
      portRef.current = await navigator.serial.requestPort()
    }
    const dfu = new Dfu(portRef.current)
    instanceRef.current = dfu
    await dfu.dfuUpdate(blob, (progress: number) => {
      setState(s => ({ ...s, percent: progress }))
      appendLog(`Progress: ${progress}%\n`)
    })
    setState(s => ({ ...s, percent: 100 }))
  }

  /** Flash an nRF52 DFU zip the caller already fetched and checked (third-party firmware). */
  async function flashZip(blob: Blob): Promise<boolean> {
    if (!supported) return false
    setState(s => ({ ...s, active: true, percent: 0, log: '', error: '' }))
    try {
      await nrfDfu(blob)
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setState(s => ({ ...s, error: msg }))
      return false
    }
  }

  async function flash(
    device: FlasherDevice,
    firmware: DeviceFirmware,
    config: FlasherConfig,
    opts: { version: string; wipe: boolean }
  ): Promise<boolean> {
    if (!supported) return false
    const versionData = firmware.version[opts.version]
    if (!versionData) return false

    setState(s => ({ ...s, active: true, percent: 0, log: '', error: '' }))

    try {
      if (device.type === 'esp32') {
        // @ts-ignore – esp32.js has no TS types
        const { ESPLoader, Transport } = await import('../lib/flasher/esp32.js')
        const port = await navigator.serial.requestPort()
        portRef.current = port
        const transport = new Transport(port, true)
        transportRef.current = transport
        const loader = new ESPLoader({
          transport,
          baudrate: 115200,
          romBaudrate: 115200,
          terminal: {
            clean: () => setState(s => ({ ...s, log: '' })),
            writeLine: (d: string) => appendLog(d + '\n'),
            write: (d: string) => appendLog(d),
          },
        })
        instanceRef.current = loader

        try {
          await loader.main()

          if (opts.wipe) {
            await loader.eraseFlash()
          }

          const fileArray: { data: string; address: number }[] = []
          for (const f of versionData.files) {
            const blob = await firmwareBlob(f, config)
            const data = await blobToBinaryString(blob)
            fileArray.push({ data, address: f.type === 'flash-wipe' ? 0x0 : 0x10000 })
          }

          await loader.writeFlash({
            fileArray,
            flashSize: 'keep',
            flashMode: 'keep',
            flashFreq: 'keep',
            eraseAll: false,
            compress: true,
            reportProgress: (_idx: number, written: number, total: number) => {
              setState(s => ({ ...s, percent: Math.round((written / total) * 100) }))
            },
            calculateMD5Hash: (_image: string) => '',
          })

          await delay(100)
          await loader.after('hard_reset')
          await delay(100)
        } finally {
          // esptool-js's HardReset only releases RTS and never asserts it, so on its
          // own it does not toggle EN. Pulse RTS like the upstream flasher does, so the
          // board actually reboots into the new firmware (or out of the bootloader
          // after a failure), then release the port so Retry can reopen it.
          await releaseEsp32(transport)
        }
        setState(s => ({ ...s, percent: 100 }))

      } else if (device.type === 'nrf52') {
        await nrfDfu(await firmwareBlob(versionData.files[0], config))
      }
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setState(s => ({ ...s, error: msg }))
      return false
    }
  }

  async function dfuMode() {
    if (!supported) return
    try {
      // @ts-ignore
      const { Dfu } = await import('../lib/flasher/dfu.js')
      const port = await navigator.serial.requestPort()
      // 1200-baud touch resets the device into the Adafruit bootloader (matches the
      // upstream flasher's `Dfu.forceDfuMode`). It then re-enumerates as a new serial
      // port, so drop this one – flash() re-requests the bootloader port.
      await Dfu.forceDfuMode(port)
      portRef.current = null
      setState(s => ({ ...s, dfuComplete: true }))
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setState(s => ({ ...s, error: msg }))
    }
  }

  async function nrfErase(device: FlasherDevice, _config: FlasherConfig) {
    if (!supported || !device.erase) return
    setState(s => ({ ...s, nrfEraserFlashing: true, nrfEraserPercent: 0 }))
    try {
      // @ts-ignore
      const { Dfu } = await import('../lib/flasher/dfu.js')
      if (!portRef.current) {
        portRef.current = await navigator.serial.requestPort()
      }
      const dfu = new Dfu(portRef.current)
      const url = `${FLASHER_BASE_URL}/${device.erase.replace('.zip', '.uf2')}`
      const resp = await fetch(url)
      const blob = await resp.blob()
      await dfu.dfuUpdate(blob, (progress: number) => {
        setState(s => ({ ...s, nrfEraserPercent: progress }))
      })
      setState(s => ({ ...s, nrfEraserPercent: 100, nrfEraserFlashing: false }))
    } catch {
      setState(s => ({ ...s, nrfEraserFlashing: false }))
    }
  }

  function reset() {
    setState({
      supported,
      active: false,
      percent: 0,
      log: '',
      error: '',
      dfuComplete: false,
      nrfEraserPercent: 0,
      nrfEraserFlashing: false,
    })
    portRef.current = null
    instanceRef.current = null
    transportRef.current = null
  }

  return { ...state, flash, flashZip, dfuMode, nrfErase, reset }
}
