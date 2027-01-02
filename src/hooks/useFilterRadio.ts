// A light USB serial connection for the filter templates page: connect, read the
// packet filter, send filter commands. It uses the same SerialCLI and the same
// readFilterFromDevice as USB Setup, but reads nothing else from the radio.
import { useCallback, useRef, useState } from 'react'
import {
  readFilterFromDevice, type AdvertCache, type FilterFeatures, type FilterSettings,
} from '../lib/config/filterCommands'
import { sendFilterCommands, type SendResult } from '../lib/config/filterSend'

interface Cli {
  connect: (baud: number) => Promise<boolean>
  disconnect: () => Promise<void>
  sendCommand: (cmd: string) => Promise<string>
}

export interface FilterRadio {
  settings: FilterSettings
  features: FilterFeatures
  advertCache: AdvertCache | null
}

export type FilterRadioState = 'disconnected' | 'connecting' | 'connected' | 'nofilter'

export function useFilterRadio() {
  const supported = typeof navigator !== 'undefined' && 'serial' in navigator
  const [state, setState] = useState<FilterRadioState>('disconnected')
  const [radio, setRadio] = useState<FilterRadio | null>(null)
  const [busy, setBusy] = useState(false)
  const cliRef = useRef<Cli | null>(null)

  const read = useCallback(async () => {
    const cli = cliRef.current
    if (!cli) return null
    setBusy(true)
    try {
      const r = await readFilterFromDevice(cmd => cli.sendCommand(cmd))
      setRadio(r)
      setState(r ? 'connected' : 'nofilter')
      return r
    } finally {
      setBusy(false)
    }
  }, [])

  const connect = useCallback(async () => {
    if (!supported) return
    setState('connecting')
    try {
      // @ts-ignore: plain JS module
      const { SerialCLI } = await import('../lib/config/serial-cli.js')
      const cli = new SerialCLI(false) as Cli
      if (!(await cli.connect(115200))) throw new Error('Connection failed')
      cliRef.current = cli
      await read()
    } catch {
      cliRef.current = null
      setState('disconnected')
    }
  }, [supported, read])

  const disconnect = useCallback(async () => {
    try { await cliRef.current?.disconnect() } catch { /* ignore */ }
    cliRef.current = null
    setRadio(null)
    setState('disconnected')
  }, [])

  /**
   * Send commands in order, then read the filter again. Returns what came of each command and
   * what the radio has now. When the radio does not answer that read, `after` is null and the
   * connection is closed: nothing may be compared with what it had before.
   */
  const send = useCallback(async (
    cmds: string[], onProgress?: (done: number) => void,
  ): Promise<{ results: SendResult[]; after: FilterRadio | null }> => {
    const cli = cliRef.current
    if (!cli) throw new Error('not connected')
    setBusy(true)
    let results: SendResult[]
    try {
      results = await sendFilterCommands(cmd => cli.sendCommand(cmd), cmds, onProgress)
    } finally {
      setBusy(false)
    }
    const after = await read().catch(() => null)
    if (!after) await disconnect()
    return { results, after }
  }, [read, disconnect])

  return { supported, state, radio, busy, connect, disconnect, send, read }
}
