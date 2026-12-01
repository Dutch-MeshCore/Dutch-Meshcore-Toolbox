import { useMemo } from 'react'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import { useQueryParam } from '../hooks/useQueryParam'
import CopyButton from '../components/page/CopyButton'
import SectionHeading from '../components/page/SectionHeading'
import OnThisPage from '../components/page/OnThisPage'
import {
  FIRMWARE_VARIANTS, FW_DEVICE_TYPES, FW_CATEGORIES,
  FW_CATEGORY_LABEL_KEYS, FW_NOTE_LABEL_KEYS,
  getCommandsForContext, searchCommands, localizedDesc,
  type DeviceTypeKey, type CliCommand, type CategoryKey,
} from '../lib/cli/firmwareRegistry'

const VARIANT_ORDER = ['meshcore', 'dmc-repeater', 'dmc-mqtt', 'dmc-companion', 'dmc-comp-obs', 'meshcomod']

export default function CliWikiPage() {
  const { t, lang } = useLang()
  // The view is in the URL (#/cli-wiki?variant=dmc-mqtt&type=repeater&q=region), so it can be shared and survives a reload.
  const [variantParam, setVariantId] = useQueryParam('variant', 'meshcore')
  const variantId = VARIANT_ORDER.includes(variantParam) ? variantParam : 'meshcore'
  const variant = FIRMWARE_VARIANTS[variantId]
  const [typeParam, setDeviceType] = useQueryParam('type', '')
  const [query, setQuery] = useQueryParam('q', '')

  const activeDeviceType = (variant.deviceTypes as string[]).includes(typeParam) ? (typeParam as DeviceTypeKey) : variant.deviceTypes[0]

  const commands = useMemo(() => {
    const ctx = getCommandsForContext(variantId, FW_DEVICE_TYPES[activeDeviceType].id)
    return searchCommands(ctx, query)
  }, [variantId, activeDeviceType, query])

  const byCategory = useMemo(() => {
    const groups = new Map<CategoryKey, CliCommand[]>()
    for (const c of commands) {
      if (!groups.has(c.category)) groups.set(c.category, [])
      groups.get(c.category)!.push(c)
    }
    return [...groups.entries()].sort(
      (a, b) => Object.keys(FW_CATEGORIES).indexOf(a[0]) - Object.keys(FW_CATEGORIES).indexOf(b[0])
    )
  }, [commands])

  return (
    <>
      <PageLayout className="cli-wiki-page">
        <PageHead lead={t('wiki_intro')} />
        <OnThisPage sections={byCategory.map(([cat]) => ({ id: `cat-${cat}`, title: t(FW_CATEGORY_LABEL_KEYS[cat]) }))} />

        <div className="wiki-controls">
          <label className="wiki-control-label">{t('wiki_variant')}</label>
          <div className="tabs" role="tablist">
            {VARIANT_ORDER.map(id => (
              <button
                key={id}
                role="tab"
                aria-selected={variantId === id}
                title={t(FIRMWARE_VARIANTS[id].shortDescKey)}
                onClick={() => setVariantId(id)}
              >
                {FIRMWARE_VARIANTS[id].name}
              </button>
            ))}
          </div>
          <p className="wiki-variant-desc">{t(variant.fullDescKey)}</p>
          <a className="wiki-variant-src" href={variant.source} target="_blank" rel="noopener noreferrer">{t('wiki_view_source')}</a>
          {variant.docs && (
            <p className="wiki-variant-docs">
              {t('wiki_docs')}{' '}
              {variant.docs.map((d, i) => (
                <span key={d.href}>
                  {i > 0 && ' · '}
                  <a href={d.href} target="_blank" rel="noopener noreferrer">{t(d.labelKey)}</a>
                </span>
              ))}
            </p>
          )}

          <label className="wiki-control-label">{t('wiki_device')}</label>
          <div className="wiki-device-chips">
            {variant.deviceTypes.map(dt => (
              <button
                key={dt}
                className={`chip${activeDeviceType === dt ? ' chip-active' : ''}`}
                onClick={() => setDeviceType(dt)}
              >
                {FW_DEVICE_TYPES[dt].icon} {t(FW_DEVICE_TYPES[dt].nameKey)}
              </button>
            ))}
          </div>
          <p className="wiki-device-desc">{t(FW_DEVICE_TYPES[activeDeviceType].descKey)}</p>

          <input
            className="wiki-search"
            type="search"
            placeholder={t('wiki_search')}
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>

        {byCategory.length === 0 ? (
          <p className="wiki-empty">{t('wiki_none')}</p>
        ) : (
          byCategory.map(([cat, cmds]) => (
            <div className="panel wiki-category" key={cat}>
              <SectionHeading id={`cat-${cat}`} className="panel-legend">{t(FW_CATEGORY_LABEL_KEYS[cat])}</SectionHeading>
              <ul className="wiki-cmd-list">
                {cmds.map(c => (
                  <li className="wiki-cmd" key={c.cmd}>
                    <code className="wiki-cmd-code">{c.cmd.trim()}</code>
                    {c.sinceVersion && <span className="wiki-badge">{c.sinceVersion}</span>}
                    {c.note && <span className="wiki-note-tag">{t(FW_NOTE_LABEL_KEYS[c.note])}</span>}
                    <span className="wiki-cmd-desc">{localizedDesc(c, lang)}</span>
                    <CopyButton text={c.cmd.trim()} />
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </PageLayout>
    </>
  )
}
