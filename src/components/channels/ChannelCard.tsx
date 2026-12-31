import { useState } from 'react'
import type { Channel } from '../../types'
import { copyText } from '../../utils/clipboard'
import { fmtDate, relativeTime } from '../../utils/formatDate'
import { useLang } from '../../hooks/useLang'
import { capList, countryCode, summaryScopes } from '../../utils/channelReach'
import { isAppChannelName } from '../../utils/channelName'
import ReachText from './ReachText'

/** Cards stay a fixed shape: global channels have over a thousand scopes. */
const MAX_SCOPES = 6
const MAX_COUNTRIES = 5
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

export default function ChannelCard({ channel: c, selected, onToggleSelect, onCopy, onEdit: _onEdit, onInfo, readOnlyActions = false }: Props) {
  const { t } = useLang()
  const [copiedName, setCopiedName] = useState(false)
  const [copiedKey,  setCopiedKey]  = useState(false)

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
  const scopes = summaryScopes(c.scopes, MAX_SCOPES)
  const scopeCount = c.scopes?.length ?? 0

  const cardClass = [
    'card',
    selected ? 'selected' : '',
  ].filter(Boolean).join(' ')

  return (
    <div className={cardClass}>
      <div className="card-head">
        <div className="card-head-left">
          <input
            type="checkbox"
            className="card-cb"
            checked={selected}
            onChange={() => onToggleSelect(c.channel)}
          />
          <span
            className="channel-name"
            title={t('card_title_name')}
            onClick={handleCopyName}
          >
            {c.channel}
          </span>
        </div>
        {c.encrypted && <div className="badges"><span className="scope-tag">🔒 {t('card_encrypted')}</span></div>}
      </div>

      {!isAppChannelName(c.channel) && (
        <button type="button" className="name-warn" onClick={() => onInfo(c)}>
          <span aria-hidden="true">⚠</span> {t('name_not_in_app')}
        </button>
      )}

      {(countries.shown.length || regions.shown.length) ? (
        <div className="card-place">
          {countries.shown.length ? (
            <span className="card-countries" title={(c.countries ?? []).join(', ')}>
              {countries.shown.map(n => <span key={n} className="cc">{countryCode(n)}</span>)}
              {countries.more ? <span className="cc cc-more">+{countries.more}</span> : null}
            </span>
          ) : null}
          {regions.shown.length ? (
            <span className="card-regions" title={(c.regions ?? []).join(', ')}>
              {regions.shown.join(', ')}{regions.more ? ` +${regions.more}` : ''}
            </span>
          ) : null}
        </div>
      ) : null}

      {scopeCount ? (
        <div className="scopes-row">
          {scopes.shown.map(s => <span key={s} className="scope-tag">{s}</span>)}
          {scopes.more ? (
            <button
              type="button"
              className="scope-tag scope-more"
              title={t('more_scopes_title').replace('{n}', scopeCount.toLocaleString())}
              onClick={() => onInfo(c)}
            >
              +{scopes.more.toLocaleString()}
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="card-dates">
        {c.message_amount != null && (
          <span className="cd-item">
            <span className="cd-label">{t('card_messages')}</span>
            {c.message_amount.toLocaleString()}
          </span>
        )}
        {c.last_seen && (
          <span className="cd-item" title={fmtDate(c.last_seen)}>
            <span className="cd-label">{t('card_last_seen')}</span>
            {relativeTime(c.last_seen)}
          </span>
        )}
        {scopeCount ? (
          <span className="cd-item cd-reach">
            <ReachText countries={c.countries?.length ?? 0} scopes={scopeCount} />
          </span>
        ) : null}
      </div>

      {c.last_message && (
        <div className="notes-text clamp-2" title={c.last_message}>
          {c.last_sender ? <strong>{c.last_sender}: </strong> : null}{c.last_message}
        </div>
      )}

      <div className="card-actions">
        {!readOnlyActions && (
          <button
            className={`act${copiedName ? ' copied' : ''}`}
            onClick={handleCopyName}
          >
            {copiedName ? t('card_copied') : t('card_copy_name')}
          </button>
        )}
        {!readOnlyActions && (
          <button
            className={`act${copiedKey ? ' copied' : ''}`}
            onClick={handleCopyKey}
          >
            {copiedKey ? t('card_copied') : t('card_copy_key')}
          </button>
        )}
        <button className="act" onClick={() => onInfo(c)}>
          {t('card_details')}
        </button>
      </div>
    </div>
  )
}
