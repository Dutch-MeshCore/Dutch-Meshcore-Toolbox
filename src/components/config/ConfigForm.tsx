import { useState } from 'react'
import { useLang } from '../../hooks/useLang'
import type { SerialDeviceInfo, DeviceVars, RadioPreset } from '../../types'
import { utf8ByteLength, nameMaxBytes, ownerInfoBytes, OWNER_INFO_MAX_BYTES, afToDutyCycle, dutyCycleToAf, matchPreset, parseFirmwareVersion, versionAtLeast, varSupported } from '../../utils/configUtils'
import VanityKeyDialog from './VanityKeyDialog'
import ConsoleDialog from './ConsoleDialog'
import MapDialog from './MapDialog'
import { useVanityKey } from '../../hooks/useVanityKey'
import FilterSettingsForm from './FilterSettingsForm'
import RegionSettingsForm from './RegionSettingsForm'
import RegionGatingForm from './RegionGatingForm'
import BatteryGateForm from './BatteryGateForm'
import MeshClockForm from './MeshClockForm'
import PowerForm from './PowerForm'
import Radio2Form from './Radio2Form'
import FleetForm from './FleetForm'
import MqttSettingsForm from './MqttSettingsForm'
import HardwareSettingsForm from './HardwareSettingsForm'
import PanelHelp from './PanelHelp'
import { defaultFilterSettings } from '../../lib/config/filterCommands'
import { RO_PASSWORD_MAX_LENGTH } from '../../lib/config/roPassword'
import { Link } from 'react-router-dom'
import { defineCopy, pickCopy } from '../../locales'
import { isFuotaVersion } from '../../lib/fuota'

// A node on MeshCore FUOTA (third-party firmware): the DMC panels stay hidden because it does
// not answer their commands; say why, and where its own help is.
const fuotaCopy = defineCopy('configFuota', {
  en: { note: 'This node runs MeshCore FUOTA, third-party firmware by Marcel Verdult. It has none of the DMC features (packet filter, region gating, DMC MQTT and so on), so those panels stay hidden. Report its problems to its author.', link: 'About MeshCore FUOTA' },
  nl: { note: 'Deze node draait MeshCore FUOTA, firmware van derden van Marcel Verdult. Het heeft geen van de DMC-functies (pakketfilter, region gating, DMC-MQTT enzovoort), dus die panelen blijven verborgen. Meld problemen ermee bij de maker.', link: 'Over MeshCore FUOTA' },
  de: { note: 'Dieser Node läuft mit MeshCore FUOTA, Firmware von Dritten von Marcel Verdult. Sie hat keine der DMC-Funktionen (Paketfilter, Region Gating, DMC-MQTT usw.), daher bleiben diese Panels ausgeblendet. Melde Probleme damit ihrem Autor.', link: 'Über MeshCore FUOTA' },
})

interface Props {
  device: SerialDeviceInfo
  busy: string
  presets: RadioPreset[]
  showAdvanced: boolean
  onToggleAdvanced: () => void
  onUpdate: (patch: Partial<SerialDeviceInfo>) => void
  onSave: () => void
  onSendAdvert: (zeroHop: boolean) => void
  onStartOta: () => void
  onReboot: () => void
  onFactoryReset: () => void
  onSyncClock: () => void
  onSendCommand: (cmd: string) => Promise<string>
  onExport: () => void
  onImport: (json: string) => void
  onReadMqtt: () => Promise<void>
}

export default function ConfigForm({
  device, busy, presets, showAdvanced, onToggleAdvanced,
  onUpdate, onSave, onSendAdvert, onStartOta, onReboot, onFactoryReset,
  onSyncClock, onSendCommand, onExport, onImport, onReadMqtt,
}: Props) {
  const { t, lang } = useLang()
  const fuotaNote = pickCopy(fuotaCopy, lang)
  const [consoleOpen, setConsoleOpen] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [vanityOpen, setVanityOpen] = useState(false)
  const [showDmc, setShowDmc] = useState(false)
  const [showRegion, setShowRegion] = useState(false)
  const [showRegionGating, setShowRegionGating] = useState(false)
  const [showBatGate, setShowBatGate] = useState(false)
  const [showMeshClock, setShowMeshClock] = useState(false)
  const [showPower, setShowPower] = useState(false)
  const [showRadio2, setShowRadio2] = useState(false)
  const [showFleet, setShowFleet] = useState(false)
  const [showMqtt, setShowMqtt] = useState(false)
  const [mqttLoaded, setMqttLoaded] = useState(false)
  const [advertZeroHop, setAdvertZeroHop] = useState(false)
  const vanity = useVanityKey()

  const vars = device.vars
  const nameBytes = utf8ByteLength(vars.name)
  const nameMax = nameMaxBytes(vars.lat, vars.lon)

  function patchVars(patch: Partial<DeviceVars>) {
    onUpdate({ vars: { ...vars, ...patch } })
  }

  // A companion console only has the companion CLI subset: show what it answered.
  const companion = !!device.companion
  const has = (key: keyof DeviceVars) => !companion || key in device.varsDevice

  // ── Section: Info & Actions ──────────────────────────────────────────────────
  const InfoSection = (
    <div className="panel">
      <div className="panel-legend">{t('config_section_info')}</div>

      <div className="field-row">
        <div className="field-group">
          <label>Version</label>
          <input value={device.version} readOnly />
        </div>
        {!companion && (
          <div className="field-group">
            <label>Clock</label>
            <input value={device.clock} readOnly />
          </div>
        )}
        {companion && (
          <div className="field-group">
            <label>Role</label>
            <input value={device.role} readOnly />
          </div>
        )}
      </div>

      {!companion && (
        <div className="field-row">
          <div className="field-group">
            <label>Role</label>
            <input value={device.role} readOnly />
          </div>
          <div className="field-group">
            <label>Public Key</label>
            <input value={device.pubKey} readOnly />
          </div>
        </div>
      )}
      {companion && <p className="field-hint">{t('config_companion_hint')}</p>}
      {isFuotaVersion(device.version) && (
        <div className="note warn" role="note">
          {fuotaNote.note}{' '}<Link to="/flasher-fuota">{fuotaNote.link}</Link>
        </div>
      )}

      <div className="action-bar mt-5">
        <button className="btn" onClick={() => setConsoleOpen(true)}>🖥 {t('config_console')}</button>
        <button className="btn" onClick={onExport}>⬆ {t('config_export')}</button>
        <label className="btn pointer">
          ⬇ {t('config_import')}
          <input type="file" accept=".json" className="d-none" onChange={e => {
            const f = e.target.files?.[0]
            if (!f) return
            const reader = new FileReader()
            reader.onload = () => { try { onImport(reader.result as string) } catch { /* ignore */ } }
            reader.readAsText(f)
            e.target.value = ''
          }} />
        </label>
        {!companion && <button className="btn" onClick={onSyncClock}>🕐 {t('config_sync_clock')}</button>}
        {!companion && <span className="advert-action">
          <button className="btn" onClick={() => onSendAdvert(advertZeroHop)}>{t('config_send_advert')}</button>
          <select
            className="advert-mode"
            value={advertZeroHop ? 'direct' : 'flood'}
            title={t('config_advert_type')}
            aria-label={t('config_advert_type')}
            onChange={e => setAdvertZeroHop(e.target.value === 'direct')}
          >
            <option value="flood">{t('config_advert_flood')}</option>
            <option value="direct">{t('config_advert_direct')}</option>
          </select>
        </span>}
        {!companion && <button className="btn" onClick={onStartOta}>{t('config_start_ota')}</button>}
        <button className="btn" onClick={onReboot}>{t('config_reboot')}</button>
        {!companion && <button className="btn" onClick={onFactoryReset}>{t('config_factory_reset')}</button>}
      </div>
    </div>
  )

  // ── Section: Name & Location ─────────────────────────────────────────────────
  const LocationSection = (
    <div className="panel">
      <div className="panel-legend panel-legend--help">
        <span>{t('config_section_location')}</span>
        <PanelHelp id="location" />
      </div>

      <div className="field-group">
        <label>Name</label>
        <input
          value={vars.name}
          maxLength={nameMax}
          onChange={e => patchVars({ name: e.target.value })}
        />
        <div className={`byte-counter${nameBytes > nameMax ? ' over' : ''}`}>
          {nameBytes}/{nameMax} bytes
        </div>
      </div>

      {!companion && <>
      <div className="field-row">
        <div className="field-group">
          <label>Latitude</label>
          <input
            type="number"
            step="0.00001"
            value={vars.lat}
            onChange={e => patchVars({ lat: parseFloat(e.target.value) || 0 })}
          />
        </div>
        <div className="field-group">
          <label>Longitude</label>
          <input
            type="number"
            step="0.00001"
            value={vars.lon}
            onChange={e => patchVars({ lon: parseFloat(e.target.value) || 0 })}
          />
        </div>
      </div>

      <button className="btn" onClick={() => setMapOpen(true)}>🗺 Pick on map</button>
      </>}
    </div>
  )

  // ── Section: Access ───────────────────────────────────────────────────────────
  const AccessSection = (
    <div className="panel">
      <div className="panel-legend panel-legend--help">
        <span>{t('config_section_access')}</span>
        <PanelHelp id="access" />
      </div>

      <label className="check-row">
        <input
          type="checkbox"
          checked={vars['allow.read.only']}
          onChange={e => patchVars({ 'allow.read.only': e.target.checked })}
        />
        Allow read-only access
      </label>

      <div className="field-group mt-5">
        <label>Guest password</label>
        <input
          value={vars['guest.password']}
          maxLength={15}
          onChange={e => patchVars({ 'guest.password': e.target.value })}
          placeholder={t('hint_blank_disable')}
        />
      </div>

      {varSupported('ro.password', parseFirmwareVersion(device.version), device.role) && (
        <div className="field-group">
          <label htmlFor="cfg-ro-password">Read-only password</label>
          <input
            id="cfg-ro-password"
            value={vars['ro.password']}
            maxLength={RO_PASSWORD_MAX_LENGTH}
            onChange={e => patchVars({ 'ro.password': e.target.value })}
            placeholder={t('hint_blank_disable')}
          />
        </div>
      )}

      <div className="field-group">
        <label>Admin password</label>
        <input
          type="password"
          value={device.password}
          maxLength={15}
          onChange={e => onUpdate({ password: e.target.value })}
          placeholder={t('hint_blank_keep')}
        />
      </div>
    </div>
  )

  // ── Section: Room Server ──────────────────────────────────────────────────────
  // Since v1.18 a room server refuses `set repeat on` (ERR - repeat now deprecated);
  // turning an old repeat setting off still works, so the box is off-only there.
  const repeatDeprecated = versionAtLeast(parseFirmwareVersion(device.version), [1, 18, 0])
  // `get role` on a room server answers "room_server" (its getRole() in MyMesh.h).
  const RoomSection = device.role === 'room_server' ? (
    <div className="panel">
      <div className="panel-legend panel-legend--help">
        <span>{t('config_section_room')}</span>
        <PanelHelp id="room" />
      </div>
      <label className="check-row">
        <input
          type="checkbox"
          checked={vars.repeat}
          disabled={repeatDeprecated && !device.varsDevice.repeat}
          onChange={e => patchVars({ repeat: e.target.checked })}
        />
        Enable repeat
      </label>
      {repeatDeprecated && <p className="field-hint">{t('config_repeat_deprecated')}</p>}
    </div>
  ) : null

  // ── Section: Radio ────────────────────────────────────────────────────────────
  const currentPreset = matchPreset(presets, vars.radio)
  const dutyCycle = afToDutyCycle(vars.af)

  const RadioSection = (
    <div className="panel">
      <div className="panel-legend panel-legend--help">
        <span>{t('config_section_radio')}</span>
        <PanelHelp id="radio" />
      </div>

      {presets.length > 0 && (
        <div className="field-group">
          <label>Preset</label>
          <select
            value={currentPreset.title}
            onChange={e => {
              const p = presets.find(x => x.title === e.target.value)
              if (!p) return
              patchVars({
                radio: {
                  freq: p.frequency ? p.frequency.toFixed(3) : vars.radio.freq,
                  bw: p.bandwidth ? String(p.bandwidth) : vars.radio.bw,
                  sf: p.spreading_factor ? String(p.spreading_factor) : vars.radio.sf,
                  cr: p.coding_rate ? String(p.coding_rate) : vars.radio.cr,
                },
              })
            }}
          >
            {presets.map(p => <option key={p.title} value={p.title}>{p.title}</option>)}
            {!presets.some(p => p.title === currentPreset.title) && (
              <option value={currentPreset.title}>{currentPreset.title}</option>
            )}
          </select>
        </div>
      )}

      <div className="field-row">
        <div className="field-group">
          <label>Frequency (MHz)</label>
          <input
            type="number" step="0.001"
            value={vars.radio.freq}
            onChange={e => patchVars({ radio: { ...vars.radio, freq: e.target.value } })}
          />
        </div>
        <div className="field-group">
          <label>Bandwidth (kHz)</label>
          <input
            type="number"
            value={vars.radio.bw}
            onChange={e => patchVars({ radio: { ...vars.radio, bw: e.target.value } })}
          />
        </div>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label>Spreading Factor</label>
          <input
            type="number" min={5} max={12}
            value={vars.radio.sf}
            onChange={e => patchVars({ radio: { ...vars.radio, sf: e.target.value } })}
          />
        </div>
        <div className="field-group">
          <label>Coding Rate</label>
          <input
            type="number" min={5} max={8}
            value={vars.radio.cr}
            onChange={e => patchVars({ radio: { ...vars.radio, cr: e.target.value } })}
          />
        </div>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label>TX Power</label>
          <input type="number" value={vars.tx} onChange={e => patchVars({ tx: Number(e.target.value) })} />
        </div>
        <div className="field-group">
          <label>Duty cycle % (AF = {vars.af})</label>
          <input
            type="number" min={1} max={100}
            value={dutyCycle}
            onChange={e => patchVars({ af: dutyCycleToAf(Number(e.target.value)) })}
          />
        </div>
      </div>
    </div>
  )

  // ── Section: Advertising ─────────────────────────────────────────────────────
  const AdvertSection = (
    <div className="panel">
      <div className="panel-legend panel-legend--help">
        <span>{t('config_section_advert')}</span>
        <PanelHelp id="advert" />
      </div>

      <div className="field-row">
        <div className="field-group">
          <label>Advert interval (60-240 min, 0 = off)</label>
          <input
            type="number" min={0} max={240}
            value={vars['advert.interval']}
            onChange={e => patchVars({ 'advert.interval': Number(e.target.value) })}
          />
        </div>
        <div className="field-group">
          <label>Flood advert interval (3-168 h, 0 = off)</label>
          <input
            type="number" min={0} max={168}
            value={vars['flood.advert.interval']}
            onChange={e => patchVars({ 'flood.advert.interval': Number(e.target.value) })}
          />
        </div>
      </div>

      <div className="field-group">
        <label>Flood max (hops)</label>
        <input
          type="number" min={0} max={64}
          value={vars['flood.max']}
          onChange={e => patchVars({ 'flood.max': Number(e.target.value) })}
        />
      </div>
    </div>
  )

  // ── Section: Owner Info ───────────────────────────────────────────────────────
  const ownerBytes = ownerInfoBytes(vars['owner.info'])

  const OwnerSection = (
    <div className="panel">
      <div className="panel-legend panel-legend--help">
        <span>{t('config_section_owner')}</span>
        <PanelHelp id="owner" />
      </div>

      <div className="field-group">
        <label>Owner info (| = newline on device)</label>
        <textarea
          rows={3}
          value={vars['owner.info']}
          onChange={e => patchVars({ 'owner.info': e.target.value })}
          placeholder="e.g. John Doe|City"
        />
        <div className={`byte-counter${ownerBytes > OWNER_INFO_MAX_BYTES ? ' over' : ''}`}>
          {ownerBytes}/{OWNER_INFO_MAX_BYTES} bytes
        </div>
      </div>

      <div className="field-group mt-5">
        <label>Public key</label>
        <div className="flex-row-5">
          <input value={device.pubKey} readOnly className="flex-1" />
          <button className="btn" onClick={() => setVanityOpen(true)}>✨ Vanity</button>
        </div>
      </div>
    </div>
  )

  // ── Section: Advanced ─────────────────────────────────────────────────────────
  const AdvancedSection = showAdvanced ? (
    <div className="panel">
      <div className="panel-legend panel-legend--help">
        <span>{t('config_section_advanced')}</span>
        <PanelHelp id="advanced" />
      </div>

      <div className="field-row">
        {has('rxdelay') && (
          <div className="field-group">
            <label>RX delay factor (0-20)</label>
            <input type="number" step="0.1" value={vars.rxdelay} onChange={e => patchVars({ rxdelay: parseFloat(e.target.value) || 0 })} />
          </div>
        )}
        {has('txdelay') && (
          <div className="field-group">
            <label>TX delay factor (0-2)</label>
            <input type="number" step="0.1" value={vars.txdelay} onChange={e => patchVars({ txdelay: parseFloat(e.target.value) || 0 })} />
          </div>
        )}
      </div>

      <div className="field-row">
        {has('direct.txdelay') && (
          <div className="field-group">
            <label>Direct TX delay factor (0-2)</label>
            <input type="number" step="0.1" value={vars['direct.txdelay']} onChange={e => patchVars({ 'direct.txdelay': parseFloat(e.target.value) || 0 })} />
          </div>
        )}
        {has('int.thresh') && (
          <div className="field-group">
            <label>Int. threshold</label>
            <input type="number" value={vars['int.thresh']} onChange={e => patchVars({ 'int.thresh': Number(e.target.value) })} />
          </div>
        )}
      </div>

      <div className="field-row">
        {has('agc.reset.interval') && (
          <div className="field-group">
            <label>AGC reset interval (s)</label>
            <input type="number" value={vars['agc.reset.interval']} onChange={e => patchVars({ 'agc.reset.interval': Number(e.target.value) })} />
          </div>
        )}
        {has('multi.acks') && (
          <div className="field-group">
            <label>Multi ACKs</label>
            <input value={vars['multi.acks']} onChange={e => patchVars({ 'multi.acks': e.target.value })} />
          </div>
        )}
      </div>

      <div className="field-row">
        {has('path.hash.mode') && (
          <div className="field-group">
            <label>Path hash mode</label>
            <select value={vars['path.hash.mode']} onChange={e => patchVars({ 'path.hash.mode': e.target.value })}>
              <option value="0">Default (0)</option>
              <option value="1">Mode 1</option>
              <option value="2">Mode 2</option>
            </select>
          </div>
        )}
        {has('loop.detect') && (
          <div className="field-group">
            <label>Loop detect</label>
            <select value={vars['loop.detect']} onChange={e => patchVars({ 'loop.detect': e.target.value })}>
              <option value="off">Off</option>
              <option value="minimal">Minimal</option>
              <option value="moderate">Moderate</option>
              <option value="strict">Strict</option>
            </select>
          </div>
        )}
      </div>

      <div className="field-row">
        {has('flood.max.unscoped') && (
          <div className="field-group">
            <label>Flood max unscoped (hops)</label>
            <input type="number" min={0} max={64} value={vars['flood.max.unscoped']} onChange={e => patchVars({ 'flood.max.unscoped': Number(e.target.value) })} />
          </div>
        )}
        {has('flood.max.advert') && (
          <div className="field-group">
            <label>Flood max advert (hops)</label>
            <input type="number" min={0} max={64} value={vars['flood.max.advert']} onChange={e => patchVars({ 'flood.max.advert': Number(e.target.value) })} />
          </div>
        )}
      </div>

      {has('cad') && (
        <label className="check-row">
          <input type="checkbox" checked={vars.cad} onChange={e => patchVars({ cad: e.target.checked })} />
          Channel Activity Detection (CAD)
        </label>
      )}

      {has('radio.rxgain') && (
        <label className="check-row">
          <input type="checkbox" checked={vars['radio.rxgain']} onChange={e => patchVars({ 'radio.rxgain': e.target.checked })} />
          Boosted RX gain (radio.rxgain)
        </label>
      )}

      {has('adc.multiplier') && (
        <div className="field-group mt-5">
          <label>ADC multiplier (battery calibration; 0 = board default)</label>
          <input type="number" step="0.001" min={0} value={vars['adc.multiplier']} onChange={e => patchVars({ 'adc.multiplier': parseFloat(e.target.value) || 0 })} />
        </div>
      )}
    </div>
  ) : null

  // ── Section: Packet Filter (Custom DMC firmware only) ────────────────────────
  // Shown when the device responds to the `filter` probe (device.filter is set
  // by useSerialDevice only for filter-capable firmware), independent of its name.
  const FilterPanel = device.filter ? (
    <div className="panel">
      <div className="panel-legend panel-legend--help">
        <span>{t(companion ? 'config_section_cfilter' : 'config_section_filter')}</span>
        <PanelHelp id="filter" />
      </div>
      <FilterSettingsForm
        value={device.filter}
        onChange={f => onUpdate({ filter: f })}
        features={device.filterFeatures}
        advertCache={device.filterAdvertCache}
        airMeter={device.filterAirMeter}
      />
      <button
        className="btn mt-6"
        onClick={async () => {
          await onSendCommand('filter reset')
          onUpdate({ filter: defaultFilterSettings(), filterDevice: defaultFilterSettings() })
        }}
      >
        ♻ Reset filter to defaults
      </button>
    </div>
  ) : null

  return (
    <div>
      {busy && (
        <div className="note mb-75">
          ⏳ {busy}
        </div>
      )}

      {InfoSection}
      {LocationSection}
      {!companion && AccessSection}
      {RoomSection}
      {RadioSection}
      {!companion && AdvertSection}
      {!companion && OwnerSection}

      {device.filter && (
        <button className="btn mb-75" onClick={() => setShowDmc(v => !v)}>
          {showDmc ? '▲' : '▼'} {t(companion ? 'config_show_cfilter' : 'config_show_dmc')}
        </button>
      )}
      {showDmc && FilterPanel}

      {/* Vanilla region tree: base repeater feature, shown for any region-capable device. */}
      {device.region && (
        <button className="btn mb-75" onClick={() => setShowRegion(v => !v)}>
          {showRegion ? '▲' : '▼'} {t('config_show_region')}
        </button>
      )}
      {showRegion && device.region && (
        <div className="panel">
          <div className="panel-legend panel-legend--help">
            <span>{t('config_section_region')}</span>
            <PanelHelp id="region" />
          </div>
          <RegionSettingsForm
            value={device.region}
            onChange={r => onUpdate({ region: r })}
            onSendCommand={onSendCommand}
          />
        </div>
      )}

      {/* Duty-cycle region gating (dc.gate): DMC firmware that answers `get dc.gate` with on/off. */}
      {device.region && device.dcGateSupported && (
        <button className="btn mb-75" onClick={() => setShowRegionGating(v => !v)}>
          {showRegionGating ? '▲' : '▼'} {t('config_show_region_gating')}
        </button>
      )}
      {showRegionGating && device.region && device.dcGateSupported && (
        <div className="panel">
          <div className="panel-legend panel-legend--help">
            <span>{t('config_section_region_gating')}</span>
            <PanelHelp id="regionGating" />
          </div>
          <RegionGatingForm
            value={device.region}
            onChange={r => onUpdate({ region: r })}
            onSendCommand={onSendCommand}
          />
        </div>
      )}

      {/* Battery gate (bat.gate): DMC repeater firmware that answers `get bat.gate` with on/off. */}
      {device.batGate && (
        <button className="btn mb-75" onClick={() => setShowBatGate(v => !v)}>
          {showBatGate ? '▲' : '▼'} {t('config_show_batgate')}
        </button>
      )}
      {showBatGate && device.batGate && (
        <div className="panel">
          <div className="panel-legend panel-legend--help">
            <span>{t('config_show_batgate')}</span>
            <PanelHelp id="batteryGate" />
          </div>
          <BatteryGateForm
            value={device.batGate}
            onChange={batGate => onUpdate({ batGate })}
            onSendCommand={onSendCommand}
          />
        </div>
      )}

      {/* Mesh clock sync (clock mesh): DMC repeater firmware that answers with a status line. */}
      {device.meshClock && (
        <button className="btn mb-75" onClick={() => setShowMeshClock(v => !v)}>
          {showMeshClock ? '▲' : '▼'} {t('config_show_meshclock')}
        </button>
      )}
      {showMeshClock && device.meshClock && (
        <div className="panel">
          <div className="panel-legend panel-legend--help">
            <span>{t('config_show_meshclock')}</span>
            <PanelHelp id="meshClock" />
          </div>
          <MeshClockForm
            value={device.meshClock}
            onChange={meshClock => onUpdate({ meshClock })}
            onSendCommand={onSendCommand}
          />
        </div>
      )}

      {/* Power (radio.rxps, cpu.freq): only when the node supports at least one. */}
      {device.power && (
        <button className="btn mb-75" onClick={() => setShowPower(v => !v)}>
          {showPower ? '▲' : '▼'} {t('config_show_power')}
        </button>
      )}
      {showPower && device.power && (
        <div className="panel">
          <div className="panel-legend panel-legend--help">
            <span>{t('config_show_power')}</span>
            <PanelHelp id="power" />
          </div>
          <PowerForm
            value={device.power}
            onChange={power => onUpdate({ power })}
            onSendCommand={onSendCommand}
          />
        </div>
      )}

      {/* Second preset (radio2): DMC repeater firmware that answers `radio2` with its settings. */}
      {device.radio2 && (
        <button className="btn mb-75" onClick={() => setShowRadio2(v => !v)}>
          {showRadio2 ? '▲' : '▼'} {t('config_show_radio2')}
        </button>
      )}
      {showRadio2 && device.radio2 && (
        <div className="panel">
          <div className="panel-legend panel-legend--help">
            <span>{t('config_show_radio2')}</span>
            <PanelHelp id="radio2" />
          </div>
          <Radio2Form
            value={device.radio2}
            onChange={radio2 => onUpdate({ radio2 })}
            onSendCommand={onSendCommand}
          />
        </div>
      )}

      {/* Fleet jobs enrolment: DMC repeater firmware that answers `fleet status`. */}
      {device.fleet && (
        <button className="btn mb-75" onClick={() => setShowFleet(v => !v)}>
          {showFleet ? '▲' : '▼'} {t('config_show_fleet')}
        </button>
      )}
      {showFleet && device.fleet && (
        <div className="panel">
          <div className="panel-legend panel-legend--help">
            <span>{t('config_show_fleet')}</span>
            <PanelHelp id="fleet" />
          </div>
          <FleetForm initial={device.fleet} onSendCommand={onSendCommand} />
        </div>
      )}

      {device.mqttCapable && (
        <button
          className="btn mb-75"
          onClick={async () => {
            const next = !showMqtt
            setShowMqtt(next)
            // Skip the read if settings are already loaded or were restored from a
            // backup (an import populates device.mqtt – re-reading would clobber it).
            if (next && !mqttLoaded && !device.mqtt) { await onReadMqtt(); setMqttLoaded(true) }
          }}
        >
          {showMqtt ? '▲' : '▼'} {t('config_show_mqtt')}
        </button>
      )}
      {showMqtt && device.mqtt && (
        <div className="panel">
          <div className="panel-legend panel-legend--help">
            <span>{t('config_show_mqtt')}</span>
            <PanelHelp id="mqtt" />
          </div>
          <MqttSettingsForm
            value={device.mqtt}
            onChange={mqtt => onUpdate({ mqtt })}
            onSendCommand={onSendCommand}
          />
        </div>
      )}

      <button className="btn mb-75" onClick={onToggleAdvanced}>
        {showAdvanced ? '▲' : '▼'} {t('config_show_advanced')}
      </button>

      {AdvancedSection}

      {device.hardware && (
        <div className="panel">
          <div className="panel-legend panel-legend--help">
            <span>Serial bridge &amp; hardware</span>
            <PanelHelp id="hardware" />
          </div>
          <HardwareSettingsForm
            value={device.hardware}
            onChange={hw => onUpdate({ hardware: hw })}
          />
        </div>
      )}

      <div className="action-bar mt-100">
        <button className="btn btn-primary" onClick={onSave}>💾 {t('config_save')}</button>
      </div>

      {/* Dialogs */}
      <ConsoleDialog
        open={consoleOpen}
        content=""
        onSend={onSendCommand}
        onClose={() => setConsoleOpen(false)}
      />

      <MapDialog
        open={mapOpen}
        lat={Number(vars.lat) || 52.3}
        lon={Number(vars.lon) || 5.3}
        onSet={(lat, lon) => { patchVars({ lat, lon }); setMapOpen(false) }}
        onCancel={() => setMapOpen(false)}
      />

      <VanityKeyDialog
        open={vanityOpen}
        phase={vanity.phase}
        prefix={vanity.prefix}
        attempts={vanity.attempts}
        progress={vanity.progress}
        elapsed={vanity.elapsed}
        keysPerSec={vanity.keysPerSec}
        estimatedTime={vanity.estimatedTime}
        resultPubKey={vanity.resultPubKey}
        resultPrvKey={vanity.resultPrvKey}
        onPrefixChange={vanity.setPrefix}
        onGenerate={() => vanity.start(vanity.prefix)}
        onCancel={() => { vanity.cancel(); setVanityOpen(false) }}
        onApply={(pub, prv) => {
          onUpdate({ pubKey: pub, prvKey: prv })
          setVanityOpen(false)
          vanity.reset()
        }}
      />
    </div>
  )
}
