import { useRef, useState, useCallback } from 'react'
import { useLang } from './useLang'
import type { SerialDeviceInfo, DeviceVars, ConnectionState } from '../types'
import { DEFAULT_DEVICE_VARS } from '../types'
import { parseFirmwareVersion, varSupported, dutyCycleCommand } from '../utils/configUtils'
import { roPasswordSetCommand, setReplyError } from '../lib/config/roPassword'
import {
  buildFilterCommands,
  readFilterFromDevice,
  cloneFilterSettings,
  parseSharedFilterSettings,
  keepClippedLists,
  type FilterSettings,
  type FilterFeatures,
  type SkippedLists,
} from '../lib/config/filterCommands'
import {
  regionSupported, isDcGateImplemented, assembleRegionSettings, cloneRegionSettings,
  buildRegionCommands, regionToBackup, backupToRegion,
  type RegionSettings, type RegionBackup,
} from '../lib/config/regionCommands'
import {
  assembleMqttSettings,
  buildMqttCommands,
  cloneMqttSettings,
  defaultMqttSettings,
  isMqttSupportedReply,
  mqttGetCommands,
  sanitizeImportedMqtt,
  type MqttSettings,
} from '../lib/config/mqttCommands'
import {
  assembleHardwareSettings,
  buildHardwareCommands,
  cloneHardwareSettings,
  hardwareGetCommands,
  hasAnyHardware,
  sanitizeImportedHardware,
  type HardwareSettings,
} from '../lib/config/hardwareCommands'
import {
  isBatteryGateSupportedReply,
  parseBatteryGate,
  cloneBatteryGateSettings,
  buildBatteryGateCommands,
  sanitizeImportedBatteryGate,
  type BatteryGateSettings,
} from '../lib/config/batteryGateCommands'
import {
  parseMeshClockStatus,
  meshClockSettingsFromStatus,
  cloneMeshClockSettings,
  buildMeshClockCommands,
  sanitizeImportedMeshClock,
  type MeshClockSettings,
} from '../lib/config/meshClockCommands'
import {
  assemblePowerSettings,
  hasAnyPower,
  clonePowerSettings,
  buildPowerCommands,
  sanitizeImportedPower,
  type PowerSettings,
} from '../lib/config/powerCommands'
import {
  isRadio2SupportedReply,
  parseRadio2,
  cloneRadio2Settings,
  buildRadio2Commands,
  sanitizeImportedRadio2,
  type Radio2Settings,
} from '../lib/config/radio2Commands'
import { parseFleetStatus, type FleetStatus } from '../lib/config/fleetCommands'
import { COMPANION_VARS, isCompanionConsole } from '../lib/config/companionConfig'

export function useSerialDevice() {
  // Busy texts are shown in the language of the moment they are set; a ref keeps the callbacks free of it.
  const { t } = useLang()
  const tRef = useRef(t)
  tRef.current = t
  const tr = (key: Parameters<typeof t>[0]) => tRef.current(key)
  const supported = typeof navigator !== 'undefined' && 'serial' in navigator
  const [state, setState] = useState<ConnectionState>('disconnected')
  const [device, setDevice] = useState<SerialDeviceInfo | null>(null)
  const [busy, setBusy] = useState('')
  const cliRef = useRef<unknown>(null)

  const connect = useCallback(async () => {
    if (!supported) return
    setState('connecting')
    try {
      // @ts-ignore
      const { SerialCLI } = await import('../lib/config/serial-cli.js')
      const cli = new SerialCLI(false)
      const ok = await cli.connect(115200)
      if (!ok) throw new Error('Connection failed')
      cliRef.current = cli
      setState('connected')
      await _getData(cli)
    } catch {
      setState('disconnected')
    }
  }, [supported])

  const disconnect = useCallback(async () => {
    try {
      const cli = cliRef.current as { disconnect: () => Promise<void> } | null
      await cli?.disconnect()
    } catch { /* ignore */ }
    cliRef.current = null
    setDevice(null)
    setState('disconnected')
  }, [])

  async function _getData(cli: {
    getVersion: () => Promise<string>
    getClock: () => Promise<string>
    getRole: () => Promise<string>
    getPubKey: () => Promise<string>
    getVariable: (k: string) => Promise<string>
    parseVariableResponse: (r: string) => unknown
    sendCommand: (cmd: string) => Promise<string>
    lastReplyStyle?: 'arrow' | 'plain' | null
  }) {
    setBusy(tr('busy_reading_config'))
    const vers = await cli.getVersion()
    // A v1.18 companion console answers without the server CLI's `  -> ` marker. It
    // has no clock, role, keys or the server settings, so only its own subset is read.
    const companion = isCompanionConsole(cli.lastReplyStyle)
    const clock = companion ? '' : await cli.getClock()
    const role = companion ? 'companion' : await cli.getRole()
    const pubKey = companion ? '' : await cli.getPubKey()

    let prvKey = ''
    if (!companion) {
      try {
        const r = await cli.getVariable('prv.key')
        prvKey = String(cli.parseVariableResponse(r) ?? '')
      } catch { /* optional field */ }
    }

    const fwVer = parseFirmwareVersion(vers)
    const vars: DeviceVars = { ...DEFAULT_DEVICE_VARS }
    const varsDevice: Partial<DeviceVars> = {}
    const keys = companion ? COMPANION_VARS : Object.keys(DEFAULT_DEVICE_VARS) as Array<keyof DeviceVars>

    for (const key of keys) {
      if (!varSupported(key, fwVer, role)) continue
      const resp = await cli.getVariable(key)
      let value = cli.parseVariableResponse(resp) as unknown

      if (value === null) {
        if (typeof vars[key] === 'string') value = ''
        else continue
      }

      // Boolean vars (cad, radio.rxgain, repeat, allow.read.only): if the device
      // didn't answer on/off - e.g. radio.rxgain on non-SX126x boards falls through
      // to the generic `radio` reply - treat as unsupported and skip.
      if (typeof DEFAULT_DEVICE_VARS[key] === 'boolean' && typeof value !== 'boolean') continue

      if (key === 'radio') {
        const [freq, bw, sf, cr] = String(value).split(',')
        value = { freq: Number(freq).toFixed(3), bw: bw?.replace('.0', '') ?? '125', sf: sf ?? '9', cr: cr ?? '5' }
      }
      if (key === 'owner.info') value = String(value).replace(/\|/g, '\n')
      if (['rxdelay', 'txdelay', 'direct.txdelay'].includes(key) && typeof value === 'number') {
        value = Math.round((value as number) * 10) / 10
      }
      if (['lat', 'lon'].includes(key) && typeof value === 'number') {
        value = Math.round((value as number) * 100000) / 100000
      }
      if (key === 'loop.detect') value = value === false ? 'off' : String(value)
      if (key === 'multi.acks') value = String(Number(value))

      ;(vars as unknown as Record<string, unknown>)[key] = value
      ;(varsDevice as unknown as Record<string, unknown>)[key] = typeof value === 'object' ? { ...(value as object) } : value
    }

    // Detect packet-filter support by capability, not firmware name: probe the
    // `filter` command and only read the rest if it answers with a status line.
    // Stock firmware replies "> Unknown command"; custom-named DMC builds still match.
    let filter: FilterSettings | undefined
    let filterDevice: FilterSettings | undefined
    let filterFeatures: FilterFeatures | undefined
    let filterAdvertCache: SerialDeviceInfo['filterAdvertCache']
    let filterAirMeter: SerialDeviceInfo['filterAirMeter']
    try {
      const read = await readFilterFromDevice(async cmd => {
        if (cmd !== 'filter') setBusy(tr('busy_reading_filter'))
        return cli.sendCommand(cmd)
      })
      if (read) {
        filter = read.settings
        filterDevice = cloneFilterSettings(read.settings)
        filterFeatures = read.features
        filterAdvertCache = read.advertCache
        filterAirMeter = read.airMeter
      }
    } catch { /* filter is optional; ignore if unsupported or unresponsive */ }

    // Detect MQTT-observer support by capability: `get mqtt.config.valid` answers
    // valid/invalid on observer builds, "Unknown command" otherwise. The ~60
    // settings are read lazily when the panel opens (readMqtt), not here.
    let mqttCapable = false
    try {
      mqttCapable = isMqttSupportedReply(await cli.sendCommand('get mqtt.config.valid'))
    } catch { /* optional */ }

    // Base "hardware/advanced" settings (bridge / FEM / LR2021). Read eagerly (only
    // ~10 probes) and keep only when the device actually supports at least one. This
    // is bounded: a slow or unresponsive device must never stall the whole connect on
    // these probes, so cap the batch and simply skip the panel if it does not finish.
    let hardware: HardwareSettings | undefined
    let hardwareDevice: HardwareSettings | undefined
    try {
      const readHardware = async () => {
        const hwReplies: Record<string, string> = {}
        for (const cmd of hardwareGetCommands()) hwReplies[cmd] = await cli.sendCommand(`get ${cmd}`)
        return assembleHardwareSettings(hwReplies)
      }
      const hw = await Promise.race<HardwareSettings | null>([
        readHardware().catch(() => null),
        new Promise<null>(resolve => setTimeout(() => resolve(null), 6000)),
      ])
      if (hw && hasAnyHardware(hw)) { hardware = hw; hardwareDevice = cloneHardwareSettings(hw) }
    } catch { /* optional */ }

    // The region tree is a base repeater feature (v1.10+), so it is read whenever
    // the `region` dump looks valid. Duty-cycle region gating (dc.gate) is a DMC
    // feature (dmc-dev builds and the MQTT observer), detected separately: firmware
    // without it answers `get dc.gate` with `??: dc.gate` instead of on/off, and a room
    // server stores the setting without gating (see isDcGateImplemented).
    let region: RegionSettings | undefined
    let regionDevice: RegionSettings | undefined
    let dcGateSupported = false
    try {
      const tree = await cli.sendCommand('region')
      if (regionSupported(tree)) {
        setBusy(tr('busy_reading_region'))
        const dcGateReply = await cli.sendCommand('get dc.gate')
        dcGateSupported = isDcGateImplemented(dcGateReply, await cli.sendCommand('get dc.gate.status'))
        region = assembleRegionSettings({
          tree,
          home: await cli.sendCommand('region home'),
          default: await cli.sendCommand('region default'),
          dcGate: {
            enabled: dcGateReply,
            thresh: await cli.sendCommand('get dc.gate.thresh'),
            hyst: await cli.sendCommand('get dc.gate.hyst'),
          },
        })
        regionDevice = cloneRegionSettings(region)
      }
    } catch { /* region is optional; ignore if unsupported or unresponsive */ }

    // Battery gate (bat.gate) is a DMC repeater feature: firmware without it does not
    // answer `get bat.gate` with on/off, and the panel stays hidden.
    let batGate: BatteryGateSettings | undefined
    let batGateDevice: BatteryGateSettings | undefined
    if (!companion) {
      try {
        const enabled = await cli.sendCommand('get bat.gate')
        if (isBatteryGateSupportedReply(enabled)) {
          batGate = parseBatteryGate({
            enabled,
            cut: await cli.sendCommand('get bat.gate.cut'),
            resume: await cli.sendCommand('get bat.gate.resume'),
          })
          batGateDevice = cloneBatteryGateSettings(batGate)
        }
      } catch { /* optional */ }
    }

    // DMC repeater features from 4 December 2026, each detected by its own reply so
    // older firmware (which answers with an unknown-command marker) hides the panel.
    let meshClock: MeshClockSettings | undefined
    let power: PowerSettings | undefined
    let radio2: Radio2Settings | undefined
    let fleet: FleetStatus | undefined
    if (!companion) {
      try {
        const st = parseMeshClockStatus(await cli.sendCommand('clock mesh'))
        if (st) meshClock = meshClockSettingsFromStatus(st)
      } catch { /* optional */ }
      try {
        const p = assemblePowerSettings({
          rxps: await cli.sendCommand('get radio.rxps'),
          cpuFreq: await cli.sendCommand('get cpu.freq'),
        })
        if (hasAnyPower(p)) power = p
      } catch { /* optional */ }
      try {
        const r = await cli.sendCommand('radio2')
        if (isRadio2SupportedReply(r)) radio2 = parseRadio2(r)
      } catch { /* optional */ }
      try {
        fleet = parseFleetStatus(await cli.sendCommand('fleet status')) ?? undefined
      } catch { /* optional */ }
    }

    setDevice(prev => ({
      version: vers, clock, role, pubKey, prvKey, password: '', vars, varsDevice, companion,
      filter, filterDevice, filterFeatures, filterAdvertCache, filterAirMeter, mqttCapable,
      region, regionDevice, dcGateSupported,
      // Preserve already-loaded MQTT settings across re-reads (e.g. after save) and
      // resync the base snapshot to the current values so the diff stays clean.
      mqtt: prev?.mqtt,
      mqttDevice: prev?.mqtt ? cloneMqttSettings(prev.mqtt) : undefined,
      hardware, hardwareDevice,
      batGate, batGateDevice,
      meshClock, meshClockDevice: meshClock ? cloneMeshClockSettings(meshClock) : undefined,
      power, powerDevice: power ? clonePowerSettings(power) : undefined,
      radio2, radio2Device: radio2 ? cloneRadio2Settings(radio2) : undefined,
      fleet,
    }))
    setBusy('')
  }

  const readMqtt = useCallback(async () => {
    const cli = cliRef.current as { sendCommand: (c: string) => Promise<string> } | null
    if (!cli) return
    setBusy(tr('busy_reading_mqtt'))
    try {
      const replies: Record<string, string> = {}
      for (const cmd of mqttGetCommands()) {
        replies[cmd] = await cli.sendCommand(`get ${cmd}`)
      }
      const mqtt = assembleMqttSettings(replies)
      setDevice(d => (d ? { ...d, mqtt, mqttDevice: cloneMqttSettings(mqtt) } : d))
    } finally {
      setBusy('')
    }
  }, [])

  const readFilter = useCallback(async () => {
    const cli = cliRef.current as { sendCommand: (c: string) => Promise<string> } | null
    if (!cli) return
    setBusy(tr('busy_reading_filter'))
    try {
      const read = await readFilterFromDevice(cmd => cli.sendCommand(cmd))
      if (!read) return
      const filter = read.settings
      setDevice(d => (d ? {
        ...d, filter, filterDevice: cloneFilterSettings(filter), filterFeatures: read.features,
        filterAdvertCache: read.advertCache, filterAirMeter: read.airMeter,
      } : d))
    } finally {
      setBusy('')
    }
  }, [])

  const readRegion = useCallback(async () => {
    const cli = cliRef.current as { sendCommand: (c: string) => Promise<string> } | null
    if (!cli) return
    setBusy(tr('busy_reading_region'))
    try {
      const tree = await cli.sendCommand('region')
      if (!regionSupported(tree)) return
      const dcGateReply = await cli.sendCommand('get dc.gate')
      const dcGateSupported = isDcGateImplemented(dcGateReply, await cli.sendCommand('get dc.gate.status'))
      const region = assembleRegionSettings({
        tree,
        home: await cli.sendCommand('region home'),
        default: await cli.sendCommand('region default'),
        dcGate: {
          enabled: dcGateReply,
          thresh: await cli.sendCommand('get dc.gate.thresh'),
          hyst: await cli.sendCommand('get dc.gate.hyst'),
        },
      })
      setDevice(d => (d ? { ...d, region, regionDevice: cloneRegionSettings(region), dcGateSupported } : d))
    } finally {
      setBusy('')
    }
  }, [])

  const setData = useCallback(async () => {
    if (!device) return
    const cli = cliRef.current as {
      setVariable: (k: string, v: unknown) => Promise<void>
      sendCommand: (cmd: string) => Promise<string>
      reboot: () => void
    } | null
    if (!cli) return

    setBusy(tr('busy_saving'))
    const { vars, varsDevice } = device
    const fwVer = parseFirmwareVersion(device.version)
    const rebootKeys = new Set(['radio'])
    let needsReboot = false
    // Settings the firmware refused, as `key: <its reply>`, so the page can say so.
    const errors: string[] = []

    try {
      for (const key of Object.keys(vars) as Array<keyof DeviceVars>) {
        if (!varSupported(key, fwVer, device.role)) continue
        if (JSON.stringify(vars[key]) === JSON.stringify(varsDevice[key])) continue
        if (!(key in varsDevice)) continue
        if (rebootKeys.has(key)) needsReboot = true

        if (key === 'af') {
          await cli.sendCommand(dutyCycleCommand(fwVer, vars.af))
          continue
        }
        // Blank clears it with the bare command (a plain setVariable would send
        // `set ro.password ` with a dangling space). The firmware refuses a value
        // equal to the admin or guest password, and guest the other way round.
        if (key === 'ro.password' || key === 'guest.password') {
          const cmd = key === 'ro.password' ? roPasswordSetCommand(vars[key]) : `set ${key} ${vars[key]}`
          const err = setReplyError(await cli.sendCommand(cmd))
          if (err) errors.push(`${key}: ${err}`)
          continue
        }
        let value: unknown = vars[key]
        if (key === 'repeat' || key === 'allow.read.only' || key === 'cad' || key === 'radio.rxgain') value = value ? 'on' : 'off'
        if (key === 'owner.info') value = String(value).replace(/\n/g, '|')
        if (key === 'radio') {
          const r = vars.radio
          value = `${r.freq},${r.bw}.0,${r.sf},${r.cr}`
        }
        await cli.setVariable(key, value)
      }

      if (device.importPrvKey) {
        await cli.setVariable('prv.key', device.importPrvKey)
        needsReboot = true
      }

      if (device.password) {
        await cli.sendCommand(`password ${device.password}`)
        setDevice(d => d ? { ...d, password: '' } : d)
      }

      if (device.filter && device.filterDevice) {
        const filterCmds = buildFilterCommands(device.filter, device.filterDevice, device.filterFeatures)
        for (const cmd of filterCmds) {
          await cli.sendCommand(cmd)
        }
      }

      if (device.region && device.regionDevice) {
        const regionCmds = buildRegionCommands(device.region, device.regionDevice)
        for (const cmd of regionCmds) {
          await cli.sendCommand(cmd)
        }
      }

      if (device.batGate && device.batGateDevice) {
        for (const cmd of buildBatteryGateCommands(device.batGate, device.batGateDevice)) {
          await cli.sendCommand(cmd)
        }
      }

      if (device.meshClock && device.meshClockDevice) {
        for (const cmd of buildMeshClockCommands(device.meshClock, device.meshClockDevice)) await cli.sendCommand(cmd)
      }

      if (device.power && device.powerDevice) {
        for (const cmd of buildPowerCommands(device.power, device.powerDevice)) await cli.sendCommand(cmd)
      }

      if (device.radio2 && device.radio2Device) {
        for (const cmd of buildRadio2Commands(device.radio2, device.radio2Device)) await cli.sendCommand(cmd)
      }

      if (device.mqtt && device.mqttDevice) {
        const { cmds, needsReboot: rb } = buildMqttCommands(device.mqtt, device.mqttDevice)
        for (const cmd of cmds) await cli.sendCommand(cmd)
        if (rb) needsReboot = true
      }

      if (device.hardware && device.hardwareDevice) {
        const { cmds, needsReboot: rb } = buildHardwareCommands(device.hardware, device.hardwareDevice)
        for (const cmd of cmds) await cli.sendCommand(cmd)
        if (rb) needsReboot = true
      }

      await _getData(cliRef.current as unknown as Parameters<typeof _getData>[0])
      setBusy('')
      return { needsReboot, errors }
    } catch (err) {
      setBusy('')
      throw err
    }
  }, [device])

  const sendCommand = useCallback(async (cmd: string) => {
    const cli = cliRef.current as { sendCommand: (c: string) => Promise<string> } | null
    return cli?.sendCommand(cmd) ?? ''
  }, [])

  const updateDevice = useCallback((patch: Partial<SerialDeviceInfo>) => {
    setDevice(d => d ? { ...d, ...patch } : d)
  }, [])

  const exportConfig = useCallback(async () => {
    if (!device) return
    const cli = cliRef.current as {
      getVariable: (k: string) => Promise<string>
      parseVariableResponse: (r: string) => unknown
      sendCommand: (cmd: string) => Promise<string>
    } | null
    if (!cli) return

    const { vars, varsDevice } = device
    const fwVer = parseFirmwareVersion(device.version)
    const plainVars: Record<string, unknown> = {}

    for (const key of Object.keys(vars) as Array<keyof DeviceVars>) {
      if (!(key in varsDevice)) continue
      if (!varSupported(key, fwVer, device.role)) continue
      const val = vars[key]
      plainVars[key] = typeof val === 'object' && val !== null ? { ...(val as object) } : val
    }

    try {
      const r = await cli.getVariable('prv.key')
      const prvKey = cli.parseVariableResponse(r)
      if (prvKey) plainVars['prv.key'] = prvKey
    } catch { /* optional */ }

    const out: {
      vars: Record<string, unknown>
      filter?: FilterSettings
      region?: RegionBackup
      mqtt?: MqttSettings
      hardware?: HardwareSettings
      batGate?: BatteryGateSettings
      meshClock?: MeshClockSettings
      power?: PowerSettings
      radio2?: Radio2Settings
    } = {
      vars: plainVars,
    }

    // DMC packet-filter settings - only present on filter-capable firmware.
    if (device.filterDevice) out.filter = device.filterDevice

    // DMC region-gating settings - only present on region-capable firmware.
    if (device.regionDevice) out.region = regionToBackup(device.regionDevice)

    // Base bridge / FEM / LR2021 settings - only present when the device has them.
    if (device.hardwareDevice) out.hardware = device.hardwareDevice

    // DMC repeater battery gate - only present on firmware that has it.
    if (device.batGateDevice) out.batGate = device.batGateDevice

    // DMC mesh clock, power and second preset - only on firmware that has them. Fleet
    // enrolment is not backed up: the node never shows its channel secret or keys.
    if (device.meshClockDevice) out.meshClock = device.meshClockDevice
    if (device.powerDevice) out.power = device.powerDevice
    if (device.radio2Device) out.radio2 = device.radio2Device

    // DMC MQTT observer settings - read fresh so the backup is complete even if the
    // panel was never opened. Only on MQTT-capable firmware. Secrets (broker
    // passwords, tokens, alert PSK, owner key) are included - the backup is the
    // device owner's.
    if (device.mqttCapable) {
      setBusy(tr('busy_reading_mqtt_backup'))
      try {
        const replies: Record<string, string> = {}
        for (const cmd of mqttGetCommands()) replies[cmd] = await cli.sendCommand(`get ${cmd}`)
        out.mqtt = assembleMqttSettings(replies)
      } finally {
        setBusy('')
      }
    }

    const safeName = (s: string) => (s || '').replace(/[^a-zA-Z0-9_-]/g, '_')
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `config-${safeName(device.role) || 'unknown'}-${safeName(device.vars.name) || 'noname'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }, [device])

  /** Load a backup into the form. Returns the filter lists it had to leave alone; null without a device. */
  const importFromJson = useCallback((json: string): SkippedLists | null => {
    if (!device) return null
    let skipped: SkippedLists = { lists: [], rates: [], whitelistHeld: false, rulesHeld: false, filterHeld: false }
    const data = JSON.parse(json) // let caller catch
    if (!data.vars || typeof data.vars !== 'object') throw new Error('Invalid config file: missing vars.')

    const { vars } = device
    const fwVer = parseFirmwareVersion(device.version)
    const newVars = { ...vars }

    for (const key of Object.keys(vars) as Array<keyof DeviceVars>) {
      if (!(key in data.vars)) continue
      if (!varSupported(key, fwVer, device.role)) continue
      const val = data.vars[key]
      ;(newVars as unknown as Record<string, unknown>)[key] =
        typeof val === 'object' && val !== null ? { ...(val as object) } : val
    }

    const patch: Partial<SerialDeviceInfo> = { vars: newVars }
    if (data.vars['prv.key'] && !device.companion) patch.importPrvKey = data.vars['prv.key']

    // DMC packet-filter - restore only on filter-capable firmware (regular firmware
    // has no device.filter, so this is skipped). Applied vs the device's current
    // filter on save. Sanitized, so a backup from an older toolbox gets defaults for
    // fields it does not have.
    if (data.filter && device.filter) {
      const filter = parseSharedFilterSettings(JSON.stringify(data.filter))
      if (filter) ({ settings: patch.filter, skipped } = keepClippedLists(filter, device.filter, true))
    }

    // DMC MQTT observer settings - restore only on MQTT-capable firmware. Diff
    // against the device's loaded state if available, else firmware defaults
    // (a full re-apply of the backup).
    if (data.mqtt && device.mqttCapable) {
      // Live neighbor-scoping / IPv6 capability comes from the connected device, not the
      // file; missing fields in an older backup fall back to firmware defaults.
      const liveNeighbors = device.mqttDevice?.neighborsSupported ?? device.mqtt?.neighborsSupported ?? false
      const liveIpv6 = device.mqttDevice?.wifiIpv6Supported ?? device.mqtt?.wifiIpv6Supported ?? false
      patch.mqtt = sanitizeImportedMqtt(data.mqtt, liveNeighbors, liveIpv6)
      patch.mqttDevice = device.mqttDevice ?? defaultMqttSettings()
    }

    // DMC region gating - restore only on region-capable firmware. The tree comes
    // from the backup's def shorthand; dc.gate is kept from the connected device.
    // Diffed against the device's loaded state on save.
    if (data.region && device.region && device.regionDevice) {
      patch.region = backupToRegion(data.region as RegionBackup, device.regionDevice)
    }

    // Base hardware settings - restore only what the connected device supports;
    // capability flags come from the live device, values fall back to defaults.
    if (data.hardware && device.hardware && device.hardwareDevice) {
      patch.hardware = sanitizeImportedHardware(data.hardware, device.hardwareDevice)
      patch.hardwareDevice = device.hardwareDevice
    }

    // DMC repeater battery gate - restore only on firmware that has it. A threshold
    // pair the firmware would refuse keeps the device's current thresholds.
    if (data.batGate && device.batGate && device.batGateDevice) {
      patch.batGate = sanitizeImportedBatteryGate(data.batGate, device.batGateDevice)
    }

    // DMC mesh clock, power and second preset - restore only what the node has.
    if (data.meshClock && device.meshClock && device.meshClockDevice) {
      patch.meshClock = sanitizeImportedMeshClock(data.meshClock, device.meshClockDevice)
    }
    if (data.power && device.power && device.powerDevice) {
      patch.power = sanitizeImportedPower(data.power, device.powerDevice)
    }
    if (data.radio2 && device.radio2 && device.radio2Device) {
      patch.radio2 = sanitizeImportedRadio2(data.radio2, device.radio2Device)
    }

    setDevice(d => d ? { ...d, ...patch } : d)
    return skipped
  }, [device])

  return { supported, state, device, busy, connect, disconnect, setData, sendCommand, updateDevice, exportConfig, importFromJson, readMqtt, readFilter, readRegion }
}
