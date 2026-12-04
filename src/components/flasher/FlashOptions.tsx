import { useState } from 'react'
import type { FlasherDevice, DeviceFirmware, FlasherConfig } from '../../types'
import { getFirmwarePath, getRoleFwValue, sortVersionsDesc, versionOptionLabel, versionsInChannel, FLASHER_BASE_URL, type ChannelFilter } from '../../utils/flasherUtils'
import { useLang } from '../../hooks/useLang'
import FlashConfirmModal from './FlashConfirmModal'

interface Props {
  device: FlasherDevice
  firmware: DeviceFirmware
  config: FlasherConfig
  supported: boolean
  onFlash: (opts: { version: string; wipe: boolean }) => void
  onBack: () => void
  dfuComplete?: boolean
  nrfEraserPercent?: number
  nrfEraserFlashing?: boolean
  onDfuMode?: () => void
  onNrfErase?: () => void
  /** The channel picked on the device list; firmware with nothing in it offers every version. */
  channel?: ChannelFilter
}

export default function FlashOptions({
  device, firmware, config, supported,
  onFlash, onBack,
  dfuComplete = false, nrfEraserPercent = 0, nrfEraserFlashing = false,
  onDfuMode, onNrfErase,
  channel = 'all',
}: Props) {
  const { t } = useLang()
  const channelNames = { stable: t('flasher_channel_stable'), dev: t('flasher_channel_dev') }
  const allVersions = sortVersionsDesc(Object.keys(firmware.version ?? {}))
  const inChannel = versionsInChannel(allVersions, channel)
  const versions = inChannel.length > 0 ? inChannel : allVersions
  // A "Full flash" overwrites everything on the device, so when it is one of several choices
  // the user has to make that choice: nothing is preselected.
  const mustChoose = versions.length > 1 &&
    versions.some(v => firmware.version[v].files.some(f => f.type === 'flash-wipe'))
  const [version, setVersion] = useState(mustChoose ? '' : versions[0] ?? '')
  const [wipe, setWipe] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const versionData = firmware.version?.[version]
  const notes = versionData?.notes ?? ''
  const files = versionData?.files ?? []

  // DMC observer/MQTT firmware needs the merged "Full flash" (partition table) for a
  // first-time install; flag when the user picked an app-only ("App update") version.
  // Detect observer via the role AND the file names, so a custom-uploaded observer
  // .bin (role 'custom') is caught too - that's how users flash our own builds.
  const isObserver = /mqtt|observer/i.test(firmware.role) ||
    files.some(f => /observer|mqtt/i.test(f.name))
  const hasMergedFile = files.some(f => f.type === 'flash-wipe' || /-merged\.bin$/i.test(f.name))
  const observerAppUpdate = isObserver && !hasMergedFile
  const title    = getRoleFwValue(firmware, config.role, 'title')
  const subTitle = getRoleFwValue(firmware, config.role, 'subTitle')
  const tooltip  = getRoleFwValue(firmware, config.role, 'tooltip')
  const notice   = firmware.notice ? config.notice[firmware.notice] ?? '' : ''

  return (
    <div>
      <div className="device-page-header">
        <button className="btn" onClick={onBack}>← {device.name}</button>
      </div>

      <div className="panel">
        <div className="panel-legend">{title}{subTitle ? ` - ${subTitle}` : ''}</div>
        {tooltip && <p className="hint-text m-0-75">{tooltip}</p>}
        {notice && <div className="note warn" dangerouslySetInnerHTML={{ __html: notice }} />}

        <div className="field-group">
          <label>{t('flasher_version')}</label>
          <select value={version} onChange={e => setVersion(e.target.value)}>
            {mustChoose && <option value="" disabled>{t('flasher_choose_version')}</option>}
            {versions.map(v => <option key={v} value={v}>{versionOptionLabel(v, channelNames)}</option>)}
          </select>
          {mustChoose && !version && <span className="field-hint">{t('flasher_choose_version_hint')}</span>}
        </div>

        {notes && (
          <div className="hint-text pre-wrap my-5">
            <strong>{t('flasher_changelog')}</strong><br />
            <span dangerouslySetInnerHTML={{ __html: notes }} />
          </div>
        )}
      </div>

      {device.type === 'esp32' && (
        <div className="panel">
          <label className="check-row">
            <input type="checkbox" checked={wipe} onChange={e => setWipe(e.target.checked)} />
            {t('flasher_erase')}
          </label>
          {wipe && <div className="note danger">{t('flasher_erase_warn')}</div>}
        </div>
      )}

      {device.type === 'nrf52' && (
        <div className="panel">
          <div className="action-bar">
            <button className="btn" onClick={onDfuMode} disabled={!supported}>
              {dfuComplete ? `✓ ${t('flasher_dfu_active')}` : t('flasher_dfu_enter')}
            </button>
            {device.erase && <button className="btn" onClick={onNrfErase} disabled={!supported || nrfEraserFlashing || nrfEraserPercent > 0}>
              {nrfEraserPercent === 100 ? `✓ ${t('flasher_nrf_erased')}`
                : nrfEraserFlashing ? `${t('flasher_nrf_erasing')} ${nrfEraserPercent}%`
                : t('flasher_nrf_erase')}
            </button>}
          </div>
        </div>
      )}

      <div className="action-bar">
        <button
          className="btn btn-primary"
          onClick={() => setConfirmOpen(true)}
          disabled={!supported || nrfEraserFlashing || !version}
          title={supported ? t('flasher_flash_tooltip') : t('flasher_unsupported')}
        >
          ⚡ {t('flasher_flash_btn')}
        </button>
        {!firmware.customFile && files.map((f, i) => (
          <a
            key={i}
            className="btn"
            href={getFirmwarePath(f, config.staticPath, FLASHER_BASE_URL)}
            download
          >
            ⬇ {files.length > 1 ? f.title : t('flasher_download')}
          </a>
        ))}
      </div>

      {confirmOpen && (
        <FlashConfirmModal
          observerAppUpdate={observerAppUpdate}
          onCancel={() => setConfirmOpen(false)}
          onProceed={() => { setConfirmOpen(false); onFlash({ version, wipe }) }}
        />
      )}
    </div>
  )
}
