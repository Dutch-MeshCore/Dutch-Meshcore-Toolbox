// All / Stable only / Dev only: the one toggle the flasher and the changelog share, so both
// read and behave the same.
import { useLang } from '../../hooks/useLang'
import { CHANNEL_FILTERS, type ChannelFilter } from '../../utils/flasherUtils'

const LABEL = {
  all: 'channel_all',
  stable: 'channel_only_stable',
  dev: 'channel_only_dev',
} as const

export default function ChannelToggle({ value, onChange }: { value: ChannelFilter; onChange: (channel: ChannelFilter) => void }) {
  const { t } = useLang()
  return (
    <div className="view-btns channel-toggle" role="group" aria-label={t('channel_filter')}>
      {CHANNEL_FILTERS.map(c => (
        <button
          key={c}
          type="button"
          className={`view-btn${value === c ? ' active' : ''}`}
          aria-pressed={value === c}
          onClick={() => onChange(c)}
        >
          {t(LABEL[c])}
        </button>
      ))}
    </div>
  )
}
