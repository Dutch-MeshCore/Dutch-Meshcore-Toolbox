import { useMemo, useState } from 'react'
import { useLang } from '../../hooks/useLang'
import type { Channel } from '../../types'
import { copyText } from '../../utils/clipboard'
import { fmtDate } from '../../utils/formatDate'
import { groupScopesByCountry } from '../../utils/channelReach'
import { isAppChannelName, lowercaseChannel } from '../../utils/channelName'
import ReachText from './ReachText'

/** Open every country group when the list is this short; fold them otherwise. */
const OPEN_ALL_BELOW = 40

interface Props {
  channel: Channel
  onClose: () => void
}

export default function ChannelInfoModal({ channel: c, onClose }: Props) {
  const { t } = useLang()
  const [copiedKey, setCopiedKey] = useState(false)
  const [scopeQuery, setScopeQuery] = useState('')
  const scopeCount = c.scopes?.length ?? 0
  const lower = lowercaseChannel(c.channel)
  const groups = useMemo(() => {
    const q = scopeQuery.trim().toLowerCase()
    const list = q ? (c.scopes ?? []).filter(s => s.toLowerCase().includes(q)) : c.scopes
    return groupScopesByCountry(list)
  }, [c.scopes, scopeQuery])
  const openAll = scopeQuery.trim() !== '' || scopeCount < OPEN_ALL_BELOW

  async function handleCopyKey() {
    const ok = await copyText(c._key)
    if (ok) { setCopiedKey(true); setTimeout(() => setCopiedKey(false), 1500) }
  }

  return (
    <div className="modal-overlay open" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={`Details for ${c.channel}`}>

        <div className="modal-head">
          <div>
            <h2>{c.channel}</h2>
            {c._key && (
              <div
                className="channel-sub pointer"
                title={t('hint_copy_hex_key')}
                onClick={handleCopyKey}
              >
                {copiedKey ? '✓ Copied' : c._key}
              </div>
            )}
          </div>
          <button className="modal-close" onClick={onClose} aria-label={t('close')}>✕</button>
        </div>

        <div className="modal-body">

          {/* A replacer function: a channel name may hold $&. */}
          {!isAppChannelName(c.channel) && (
            <div className="note warn" role="note">
              {[
                t('name_not_in_app_why').replace('{name}', () => c.channel),
                lower && t('name_not_in_app_lower').replace('{lower}', () => lower),
                t('name_not_in_app_join'),
              ].filter(Boolean).join(' ')}
            </div>
          )}

          {/* Location */}
          {(c.countries?.length || c.regions?.length) ? (
            <div className="info-row">
              <span className="info-label">Location</span>
              <span className="info-value">
                {[(c.countries || []).join(', '), (c.regions || []).join(', ')].filter(Boolean).join(' – ')}
              </span>
            </div>
          ) : null}

          {/* Scopes, grouped per country: global channels have over a thousand. */}
          {scopeCount > 0 && (
            <div className="info-row info-row--block">
              <span className="info-label">Scopes</span>
              <span className="scope-reach">
                <ReachText countries={c.countries?.length ?? 0} scopes={scopeCount} />
              </span>
              {scopeCount >= OPEN_ALL_BELOW && (
                <input
                  type="search"
                  className="scope-filter"
                  placeholder={t('scopes_filter_placeholder')}
                  value={scopeQuery}
                  onChange={e => setScopeQuery(e.target.value)}
                  autoComplete="off"
                />
              )}
              <div className="scope-groups">
                {groups.map((g, i) => (
                  <details key={g.code || '_other'} className="scope-group" open={openAll || i === 0}>
                    <summary>
                      <span className="scope-group-name">
                        {g.code ? `${g.code.toUpperCase()} · ${g.name}` : t('scopes_other')}
                      </span>
                      <span className="scope-group-count">{g.scopes.length.toLocaleString()}</span>
                    </summary>
                    <div className="scopes-row">
                      {g.scopes.map(s => <span key={s} className="scope-tag">{s}</span>)}
                    </div>
                  </details>
                ))}
              </div>
            </div>
          )}

          {/* Encrypted */}
          <div className="info-row">
            <span className="info-label">Encrypted</span>
            <span className="info-value">{c.encrypted ? 'Yes' : 'No'}</span>
          </div>

          {/* Messages */}
          {c.message_amount != null && (
            <div className="info-row">
              <span className="info-label">Messages</span>
              <span className="info-value">{c.message_amount.toLocaleString()}</span>
            </div>
          )}

          {/* Last seen */}
          {c.last_seen && (
            <div className="info-row">
              <span className="info-label">Last activity</span>
              <span className="info-value">{fmtDate(c.last_seen)}</span>
            </div>
          )}

          {/* Last sender */}
          {c.last_sender && (
            <div className="info-row">
              <span className="info-label">Last sender</span>
              <span className="info-value">{c.last_sender}</span>
            </div>
          )}

          {/* Last message */}
          {c.last_message && (
            <div className="info-row info-row--block">
              <span className="info-label">Last message</span>
              <span className="info-value pre-wrap">{c.last_message}</span>
            </div>
          )}

        </div>

        <div className="modal-foot">
          <button className="btn" onClick={onClose}>Close</button>
        </div>

      </div>
    </div>
  )
}
