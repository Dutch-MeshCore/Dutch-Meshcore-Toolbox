// A light USB serial connection for the filter templates page: connect, read the
// packet filter, send filter commands. It uses the same SerialCLI and the same
// readFilterFromDevice as USB Setup, but reads nothing else from the radio.
import { useCallback, useRef, useState } from 'react'
import {
  readFilterFromDevice, type AdvertCache, type FilterFeatures, type FilterSettings,
} from '../lib/config/filterCommands'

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

  /** Send commands in order; returns each reply. Re-reads the filter afterwards. */
  const send = useCallback(async (cmds: string[], onProgress?: (done: number) => void) => {
    const cli = cliRef.current
    if (!cli) throw new Error('not connected')
    const replies: string[] = []
    setBusy(true)
    try {
      for (let i = 0; i < cmds.length; i++) {
        replies.push(await cli.sendCommand(cmds[i]))
        onProgress?.(i + 1)
      }
    } finally {
      setBusy(false)
    }
    await read()
    return replies
  }, [read])

  return { supported, state, radio, busy, connect, disconnect, send, read }
}

/** A reply that reports a failed filter command. */
export function isFailedReply(reply: string): boolean {
  return /\berror\b|^\s*>?\s*Failed|unknown command/i.test(reply)
}
