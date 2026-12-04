import { useState } from 'react'
import { useLang } from '../../hooks/useLang'
import {
  type BatteryGateSettings, type BatteryGateStatus,
  BAT_GATE_MIN_CUT_MV, BAT_GATE_MAX_RESUME_MV,
  validateBatteryGate, parseBatteryGateStatus, formatGateDuration,
} from '../../lib/config/batteryGateCommands'

interface Props {
  value: BatteryGateSettings
  onChange: (next: BatteryGateSettings) => void
  onSendCommand: (cmd: string) => Promise<string>
}

// DMC repeater battery gate (bat.gate), gated on device.batGate by the parent. Below
// the cut-off the repeater stops relaying other nodes' traffic but stays reachable; it
// resumes at or above the resume voltage. The save orders the two `set` commands so
// the firmware never sees an invalid pair (see buildBatteryGateCommands).
export default function BatteryGateForm({ value, onChange, onSendCommand }: Props) {
  const { t } = useLang()
  const [status, setStatus] = useState<BatteryGateStatus | null | undefined>(undefined)

  const patch = (p: Partial<BatteryGateSettings>) => onChange({ ...value, ...p })
  const error = validateBatteryGate(value)
  const errorText = error === 'cut_range' ? t('batgate_err_cut')
    : error === 'resume_range' ? t('batgate_err_resume')
    : error === 'order' ? t('batgate_err_order')
    : ''

  const mvText = (mv: number | null) => (mv === null ? t('batgate_no_reading') : `${mv} mV`)
  const statusText = (s: BatteryGateStatus): string => {
    if (!s.enabled) return `${t('batgate_off')}, ${mvText(s.mv)}`
    const parts = [
      s.state === 'suspended' ? t('batgate_suspended') : t('batgate_forwarding'),
      mvText(s.mv),
    ]
    if (s.seconds !== null) parts.push(t('batgate_for').replace('{time}', formatGateDuration(s.seconds)))
    if (s.suspendCount !== null) parts.push(t('batgate_suspend_count').replace('{n}', String(s.suspendCount)))
    if (s.held !== null) parts.push(t('batgate_held').replace('{n}', String(s.held)))
    return parts.join(', ')
  }

  return (
    <div>
      <label className="check-row">
        <input
          type="checkbox"
          checked={value.enabled}
          onChange={e => patch({ enabled: e.target.checked })}
        />
        {t('batgate_enable')}
      </label>
      <div className="field-row">
        <div className="field-group">
          <label htmlFor="batgate-cut">{t('batgate_cut')}</label>
          <input
            id="batgate-cut"
            type="number" min={BAT_GATE_MIN_CUT_MV} max={BAT_GATE_MAX_RESUME_MV - 1} step={10}
            className={error === 'cut_range' || error === 'order' ? 'input-error' : ''}
            value={Number.isNaN(value.cutMv) ? '' : value.cutMv}
            onChange={e => patch({ cutMv: e.target.value === '' ? NaN : Number(e.target.value) })}
          />
        </div>
        <div className="field-group">
          <label htmlFor="batgate-resume">{t('batgate_resume')}</label>
          <input
            id="batgate-resume"
            type="number" min={BAT_GATE_MIN_CUT_MV + 1} max={BAT_GATE_MAX_RESUME_MV} step={10}
            className={error === 'resume_range' || error === 'order' ? 'input-error' : ''}
            value={Number.isNaN(value.resumeMv) ? '' : value.resumeMv}
            onChange={e => patch({ resumeMv: e.target.value === '' ? NaN : Number(e.target.value) })}
          />
        </div>
      </div>
      {errorText && <p className="field-error" role="alert">{errorText}</p>}
      <button
        className="btn" type="button"
        onClick={async () => setStatus(parseBatteryGateStatus(await onSendCommand('get bat.gate.status')))}
      >
        {t('batgate_status')}
      </button>
      {status !== undefined && (
        <span className="ml-5" data-testid="batgate-status">{status ? statusText(status) : '-'}</span>
      )}
    </div>
  )
}
