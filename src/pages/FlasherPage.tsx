import { useEffect, useReducer, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import DeviceList from '../components/flasher/DeviceList'
import RoleSelector from '../components/flasher/RoleSelector'
import FlashOptions from '../components/flasher/FlashOptions'
import FlashProgress from '../components/flasher/FlashProgress'
import SerialConsole from '../components/flasher/SerialConsole'
import { useFlasher } from '../hooks/useFlasher'
import { useSerialConsole } from '../hooks/useSerialConsole'
import { useLang } from '../hooks/useLang'
import { useQueryParam } from '../hooks/useQueryParam'
import { CHANNEL_FILTERS, type ChannelFilter } from '../utils/flasherUtils'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import { formatDate } from '../components/page/Freshness'
import type { FlasherConfig, FlasherDevice, DeviceFirmware, FlasherStep } from '../types'
import { fetchDmcConfig } from '../utils/dutchFlasherConfig'
import { fetchAllCommunityConfigs, mergeFlasherConfigs } from '../utils/communityFirmwareConfigs'

interface State {
  step: FlasherStep
  device: FlasherDevice | null
  firmware: DeviceFirmware | null
}

type Action =
  | { type: 'SELECT_DEVICE';   device: FlasherDevice }
  | { type: 'SELECT_FIRMWARE'; firmware: DeviceFirmware }
  | { type: 'FLASH_START' }
  | { type: 'FLASH_DONE' }
  | { type: 'FLASH_ERROR' }
  | { type: 'BACK' }
  | { type: 'RESET' }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SELECT_DEVICE':
      return { step: 'device_selected', device: action.device, firmware: null }
    case 'SELECT_FIRMWARE':
      return { ...state, step: 'role_selected', firmware: action.firmware }
    case 'FLASH_START':
      return { ...state, step: 'flashing' }
    case 'FLASH_DONE':
      return { ...state, step: 'done' }
    case 'FLASH_ERROR':
      return { ...state, step: 'error' }
    case 'BACK':
      if (state.step === 'role_selected') return { ...state, step: 'device_selected', firmware: null }
      if (state.step === 'device_selected') return { step: 'idle', device: null, firmware: null }
      return state
    case 'RESET':
      return { step: 'idle', device: null, firmware: null }
    default:
      return state
  }
}

export default function FlasherPage() {
  const { t, lang } = useLang()
  const navigate = useNavigate()
  const location = useLocation()
  const openedConsoleFromQuery = useRef(false)
  const [sel, dispatch] = useReducer(reducer, { step: 'idle', device: null, firmware: null })

  const [config, setConfig] = useState<FlasherConfig | null>(null)
  const [configError, setConfigError] = useState(false)
  const [configLoading, setConfigLoading] = useState(true)
  const [generated, setGenerated] = useState<string | null>(null)

  // Stable only, dev only or all builds; in the URL (#/flasher?channel=dev) so a link opens on it.
  const [channelParam, setChannel] = useQueryParam('channel', 'all')
  const channel: ChannelFilter = (CHANNEL_FILTERS as string[]).includes(channelParam) ? channelParam as ChannelFilter : 'all'

  const flasher = useFlasher()
  const console_ = useSerialConsole()

  useEffect(() => {
    loadConfig()
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (params.get('console') !== '1') {
      openedConsoleFromQuery.current = false
      return
    }
    if (openedConsoleFromQuery.current) return
    openedConsoleFromQuery.current = true
    console_.open()
  }, [location.search])

  function loadConfig() {
    setConfigLoading(true)
    setConfigError(false)
    Promise.allSettled([fetchDmcConfig(), fetchAllCommunityConfigs()])
      .then(([dmcResult, communityResult]) => {
        if (dmcResult.status === 'rejected') {
          setConfigError(true)
        } else {
          const configs: FlasherConfig[] = [dmcResult.value]
          if (communityResult.status === 'fulfilled') configs.push(communityResult.value)
          // The date of the lists the page was built from: the older of the two.
          const dates = configs.map(cfg => cfg.generated).filter((d): d is string => !!d).sort()
          setGenerated(dates[0] ?? null)
          setConfig(mergeFlasherConfigs(configs))
        }
        setConfigLoading(false)
      })
  }

  async function handleFlash(opts: { version: string; wipe: boolean }) {
    if (!config || !sel.device || !sel.firmware) return
    dispatch({ type: 'FLASH_START' })
    // Use the return value: `flasher.error` here is still this render's (pre-flash) value.
    const ok = await flasher.flash(sel.device, sel.firmware, config, opts)
    if (!ok) dispatch({ type: 'FLASH_ERROR' })
    else dispatch({ type: 'FLASH_DONE' })
  }

  function handleRetry() {
    flasher.reset()
    dispatch({ type: 'RESET' })
  }

  function retryConfig() {
    loadConfig()
  }

  return (
    <>
      <PageLayout>
        <PageHead
          lead={t('lead_flasher')}
          actions={config && (
            <>
              <button className="btn" onClick={() => console_.open()}>{t('flasher_console')}</button>
              <button className="btn" onClick={() => navigate('/usb-config')}>{t('flasher_repeater_setup')}</button>
            </>
          )}
        />

        {config && generated && (
          <p className="freshness">{t('fw_generated').replace('{date}', formatDate(generated, lang))}</p>
        )}

        {!flasher.supported && (
          <div className="note warn">{t('flasher_unsupported')}</div>
        )}

        {configLoading && <p className="muted">{t('loading')}</p>}

        {configError && (
          <div className="note danger">
            {t('flasher_config_error')}{' '}
            <button className="btn" onClick={retryConfig}>
              {t('flasher_config_retry')}
            </button>
          </div>
        )}

        {config && sel.step === 'idle' && (
          <DeviceList
            devices={config.device}
            makerNames={config.maker}
            onSelect={d => dispatch({ type: 'SELECT_DEVICE', device: d })}
            channel={channel}
            onChannelChange={setChannel}
          />
        )}

        {config && sel.step === 'device_selected' && sel.device && (
          <RoleSelector
            device={sel.device}
            config={config}
            onSelect={fw => dispatch({ type: 'SELECT_FIRMWARE', firmware: fw })}
            onBack={() => dispatch({ type: 'BACK' })}
          />
        )}

        {config && (sel.step === 'role_selected' || sel.step === 'ready') && sel.device && sel.firmware && (
          <FlashOptions
            // A new channel (from the URL) starts the version choice over.
            key={channel}
            device={sel.device}
            firmware={sel.firmware}
            config={config}
            supported={flasher.supported}
            onFlash={handleFlash}
            onBack={() => dispatch({ type: 'BACK' })}
            dfuComplete={flasher.dfuComplete}
            nrfEraserPercent={flasher.nrfEraserPercent}
            nrfEraserFlashing={flasher.nrfEraserFlashing}
            onDfuMode={flasher.dfuMode}
            onNrfErase={() => config && sel.device && flasher.nrfErase(sel.device, config)}
            channel={channel}
          />
        )}

        {config && (sel.step === 'flashing' || sel.step === 'done' || sel.step === 'error') && sel.device && sel.firmware && (
          <FlashProgress
            device={sel.device}
            firmware={sel.firmware}
            config={config}
            percent={flasher.percent}
            log={flasher.log}
            error={flasher.error}
            onRetry={handleRetry}
            onClose={handleRetry}
            onConfigureUsb={() => navigate('/usb-config')}
          />
        )}

        <p className="device-page-footer">
          {t('flasher_source')}{' '}
          <a href="https://github.com/meshcore-dev/flasher.meshcore.io" target="_blank" rel="noopener noreferrer">
            flasher.meshcore.io
          </a>
        </p>
      </PageLayout>

      {console_.open_ && (
        <SerialConsole
          content={console_.content}
          onSend={console_.send}
          onClose={console_.close}
        />
      )}
    </>
  )
}
