import { useState, useEffect } from 'react'
import { useLang } from '../../hooks/useLang'
import type { Channel } from '../../types'
import { copyText } from '../../utils/clipboard'
import { fmtDate, relativeTime } from '../../utils/formatDate'
import { computeChannelHash } from '../../utils/channelHash'
import { capList, countryCode } from '../../utils/channelReach'
import { isAppChannelName } from '../../utils/channelName'

const MAX_COUNTRIES = 4
const MAX_REGIONS = 2

interface Props {
  channel: Channel
  selected: boolean
  onToggleSelect: (name: string) => void
  onCopy: (msg: string) => void
  onEdit: (ch: Channel) => void
  onInfo: (ch: Channel) => void
  /** When true only the ℹ button is shown; copy-key and edit are hidden. */
  readOnlyActions?: boolean
}

export default function ChannelRow({ channel: c, selected, onToggleSelect, onCopy, onEdit: _onEdit, onInfo, readOnlyActions = false }: Props) {
  const { t } = useLang()
  const [copiedName, setCopiedName] = useState(false)
  const [copiedKey,  setCopiedKey]  = useState(false)
  const [channelHash, setChannelHash] = useState<string>('…')

  useEffect(() => {
    if (!c._key) return
    computeChannelHash(c._key).then(setChannelHash).catch(() => setChannelHash('??'))
  }, [c._key])

  async function handleCopyName() {
    const name = c.channel.replace(/^#/, '')
    const ok = await copyText(name)
    if (ok) { onCopy(t('copied_name').replace('{name}', name)); setCopiedName(true); setTimeout(() => setCopiedName(false), 1500) }
  }

  async function handleCopyKey() {
    const ok = await copyText(c._key)
    if (ok) { onCopy(t('copied_key')); setCopiedKey(true); setTimeout(() => setCopiedKey(false), 1500) }
  }

  const countries = capList(c.countries, MAX_COUNTRIES)
  const regions = capList(c.regions, MAX_REGIONS)
  const scopeCount = c.scopes?.length ?? 0

  return (
    <tr>
      <td>
        <input
          type="checkbox"
          className="card-cb"
          checked={selected}
          onChange={() => onToggleSelect(c.channel)}
        />
      </td>
      <td>
        <span
          className="lt-name"
          title={t('hint_copy_channel_name')}
          onClick={handleCopyName}
          style={selected ? { color: 'var(--accent-light)' } : undefined}
        >
          {c.channel}
        </span>
        {!isAppChannelName(c.channel) && (
          <button
            type="button"
            className="name-warn name-warn--mark"
            title={t('name_not_in_app')}
            aria-label={t('name_not_in_app')}
            onClick={() => onInfo(c)}
          >
            ⚠
          </button>
        )}
      </td>
      <td>
        <span
          className="lt-key"
          title={t('hint_copy_hex_key')}
          onClick={handleCopyKey}
        >
          {copiedKey ? '✓' : c._key.slice(0, 8) + '…'}
        </span>
      </td>
      <td><span className="lt-hash">{channelHash}</span></td>
      <td>
        <span className="lt-country" title={(c.countries || []).join(', ')}>
          {countries.shown.map(countryCode).join(' ')}{countries.more ? ` +${countries.more}` : ''}
        </span>
      </td>
      <td>
        <span className="lt-region" title={(c.regions || []).join(', ')}>
          {regions.shown.join(', ')}{regions.more ? ` +${regions.more}` : ''}
        </span>
      </td>
      <td>
        {scopeCount ? (
          <button
            type="button"
            className="lt-scope lt-scope-count"
            title={t('more_scopes_title').replace('{n}', scopeCount.toLocaleString())}
            onClick={() => onInfo(c)}
          >
            {scopeCount === 1 ? c.scopes![0] : scopeCount.toLocaleString()}
          </button>
        ) : null}
      </td>
      <td><span className="lt-date" title={fmtDate(c.last_seen)}>{relativeTime(c.last_seen)}</span></td>
      <td><span className="lt-count">{c.message_amount != null ? c.message_amount.toLocaleString() : '–'}</span></td>
      <td>
        <div className="lt-acts">
          {!readOnlyActions && (
            <button
              className={`act${copiedName ? ' copied' : ''}`}
              onClick={handleCopyName}
              title={t('copy_name')}
            >
              {copiedName ? '✓' : '⎘'}
            </button>
          )}
          {!readOnlyActions && (
            <button
              className={`act${copiedKey ? ' copied' : ''}`}
              onClick={handleCopyKey}
              title={t('copy_key')}
            >
              {copiedKey ? '✓' : '🔑'}
            </button>
          )}
          <button className="act" onClick={() => onInfo(c)} title={t('view_details')}>ℹ</button>
        </div>
      </td>
    </tr>
  )
}
