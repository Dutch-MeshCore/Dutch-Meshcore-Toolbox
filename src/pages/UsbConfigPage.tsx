import { useEffect, useState } from 'react'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import { useSerialDevice } from '../hooks/useSerialDevice'
import ConfigForm from '../components/config/ConfigForm'
import { skippedText } from '../components/config/clippedLists'
import type { RadioPreset, SerialDeviceInfo } from '../types'
import { PRESETS_URL, parseRadioPresets } from '../utils/configUtils'

export default function UsbConfigPage() {
  const { t, lang } = useLang()
  const { supported, state, device, busy, connect, disconnect, setData, sendCommand, updateDevice, exportConfig, importFromJson, readMqtt } =
    useSerialDevice()
  const [presets, setPresets] = useState<RadioPreset[]>([])
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [toast, setToast] = useState('')
  // Filter lists the last backup import left alone (the node or the file has only part of them).
  const [importNote, setImportNote] = useState('')

  // Fetch radio presets once
  useEffect(() => {
    fetch(PRESETS_URL)
      .then(r => r.json())
      .then((data: unknown) => setPresets(parseRadioPresets(data)))
      .catch(() => setPresets([]))
  }, [])

  // Toast helper
  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  async function handleSave() {
    setImportNote('')
    try {
      const result = await setData()
      // A setting the firmware refused (say a read-only password equal to the guest
      // one) is shown with the firmware's own reply instead of "saved".
      showToast(result?.errors.length ? result.errors.join('; ') : t('config_saved_toast'))
      if (result?.needsReboot) {
        if (window.confirm(t('config_reboot_confirm'))) {
          await sendCommand('reboot')
        }
      }
    } catch {
      // setData already resets busy; nothing more to do
    }
  }

  async function handleSendAdvert(zeroHop: boolean) {
    // Flood advert propagates across the mesh; zero-hop only reaches direct
    // neighbours. Show the device's own reply ("OK - Advert sent" /
    // "OK - zerohop advert sent"), else a localized confirmation.
    const reply = await sendCommand(zeroHop ? 'advert.zerohop' : 'advert')
    showToast(reply?.trim() || t('config_advert_sent_toast'))
  }

  async function handleStartOta() {
    // A node that starts answers `Started: <url>` (ESP32) or `OK...` (nRF52). Anything
    // else is a refusal, such as `Error: set an admin password first`: show it as it is.
    const reply = (await sendCommand('start ota')).trim()
    showToast(!reply || /^(?:>\s*)?(?:Started|OK)\b/i.test(reply) ? t('config_ota_started_toast') : reply)
  }

  async function handleReboot() {
    // Reboot drops the serial link, so the command may not reply – show the
    // feedback immediately rather than awaiting a response that never comes.
    showToast(t('config_rebooting_toast'))
    await sendCommand('reboot')
  }

  async function handleFactoryReset() {
    showToast(t('config_factory_reset_toast'))
    await sendCommand('erase')
  }

  async function handleSyncClock() {
    // Push the browser's current time (epoch seconds, UTC) to the device, then
    // read the clock back so the displayed value reflects the new time.
    const epoch = Math.floor(Date.now() / 1000)
    await sendCommand(`time ${epoch}`)
    const clock = await sendCommand('clock')
    if (clock) updateDevice({ clock: clock.trim() })
    showToast(t('config_clock_synced_toast'))
  }

  async function handleExport() {
    await exportConfig()
    showToast(t('config_exported_toast'))
  }

  function handleImport(json: string) {
    try {
      const skipped = importFromJson(json)
      if (!skipped) return
      setImportNote(skippedText(skipped, lang))
      showToast(t('config_imported_toast'))
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('config_import_error'))
    }
  }

  // ── Unsupported browser ───────────────────────────────────────────────────────
  if (!supported) {
    return (
      <>
        <PageLayout>
          <PageHead lead={t('lead_usb_config')} />
          <div className="connect-screen">
            <p className="note warn">{t('config_unsupported')}</p>
          </div>
        </PageLayout>
      </>
    )
  }

  // ── Disconnected / connecting ─────────────────────────────────────────────────
  if (state !== 'connected' || !device) {
    return (
      <>
        <PageLayout>
          <PageHead lead={t('lead_usb_config')} />
          <div className="connect-screen">
            <button
              className="btn btn-primary"
              onClick={connect}
              disabled={state === 'connecting'}
            >
              {state === 'connecting' ? t('config_connecting') : t('config_connect')}
            </button>
            <p className="field-hint connect-hint">{t('config_companion_connect')}</p>
          </div>
        </PageLayout>
      </>
    )
  }

  // ── Connected ─────────────────────────────────────────────────────────────────
  return (
    <>
    <PageLayout>
      <PageHead
        lead={t('lead_usb_config')}
        actions={<button className="btn" onClick={() => { setImportNote(''); void disconnect() }}>{t('config_disconnect')}</button>}
      />

      {/* Busy overlay */}
      {busy && (
        <div className="busy-overlay">
          <div className="spinner" />
          <span>{busy}</span>
        </div>
      )}

      {/* Toast */}
      {toast && <div className="toast">{toast}</div>}

      {importNote && <p className="note" role="status">{t('config_section_filter')}: {importNote}</p>}

      <ConfigForm
        device={device}
        busy={busy}
        presets={presets}
        showAdvanced={showAdvanced}
        onToggleAdvanced={() => setShowAdvanced(v => !v)}
        onUpdate={(patch: Partial<SerialDeviceInfo>) => updateDevice(patch)}
        onSave={handleSave}
        onSendAdvert={handleSendAdvert}
        onStartOta={handleStartOta}
        onReboot={handleReboot}
        onFactoryReset={handleFactoryReset}
        onSyncClock={handleSyncClock}
        onSendCommand={sendCommand}
        onExport={handleExport}
        onImport={handleImport}
        onReadMqtt={readMqtt}
      />

      {/* Footer */}
      <p className="page-footer">
        {t('config_source')}{' '}
        <a
          href="https://github.com/meshcore-dev/config.meshcore.io"
          target="_blank"
          rel="noopener noreferrer"
        >
          config.meshcore.io
        </a>
      </p>
    </PageLayout>
    </>
  )
}
