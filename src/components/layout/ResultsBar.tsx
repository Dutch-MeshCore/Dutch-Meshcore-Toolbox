import { PAGE_SIZE_OPTIONS } from '../../hooks/usePagination'
import { useLang } from '../../hooks/useLang'
import type { StringKey } from '../../i18n'
import type { SortDir, SortField } from '../../types'

/** The sort dropdown's presets; a column-header sort outside these shows as "Column sort". */
const SORT_PRESETS: { field: SortField; dir: SortDir; label: StringKey }[] = [
  { field: 'nl_activity',    dir: 'asc',  label: 'sort_local' },
  { field: 'last_seen',      dir: 'desc', label: 'sort_recent' },
  { field: 'message_amount', dir: 'desc', label: 'sort_messages' },
  { field: 'scope',          dir: 'desc', label: 'sort_reach' },
  { field: 'alpha',          dir: 'asc',  label: 'sort_name' },
]

interface Props {
  count: number
  total: number
  isFiltered: boolean
  onClearFilters: () => void
  pageSize: number
  onPageSizeChange: (n: number) => void
  /** Sort dropdown; left out, no dropdown is shown. */
  sort?: { by: SortField; dir: SortDir; onChange: (by: SortField, dir: SortDir) => void }
}

export default function ResultsBar({
  count,
  total,
  isFiltered,
  onClearFilters,
  pageSize,
  onPageSizeChange,
  sort,
}: Props) {
  const { t } = useLang()
  // 'nl_activity' has a fixed order, so either direction counts as "local first".
  const preset = sort
    ? SORT_PRESETS.findIndex(p => p.field === sort.by && (p.dir === sort.dir || p.field === 'nl_activity'))
    : -1

  return (
    <div className="results-bar">
      <span>
        {t('showing')} <strong>{count}</strong>{isFiltered ? ` ${t('of')} ${total}` : ''} {t('channels_word')}
        {isFiltered && (
          <> &nbsp;·&nbsp; <button className="btn-link" onClick={onClearFilters}>{t('clear_filters')}</button></>
        )}
      </span>
      <div className="flex-center-10">
        {sort && (
          <label className="flex-center-5 results-label">
            {t('sort_label')}
            <select
              value={preset === -1 ? 'custom' : String(preset)}
              onChange={e => {
                const p = SORT_PRESETS[Number(e.target.value)]
                if (p) sort.onChange(p.field, p.dir)
              }}
              className="results-select"
            >
              {preset === -1 && <option value="custom" disabled>{t('sort_custom')}</option>}
              {SORT_PRESETS.map((p, i) => (
                <option key={p.label} value={i}>{t(p.label)}</option>
              ))}
            </select>
          </label>
        )}
        <label className="flex-center-5 results-label">
          {t('per_page')}
          <select
            value={pageSize}
            onChange={e => onPageSizeChange(Number(e.target.value))} className="results-select"
          >
            {PAGE_SIZE_OPTIONS.map(n => (
              <option key={n} value={n}>{n === 0 ? t('all_opt') : n}</option>
            ))}
          </select>
        </label>
      </div>
    </div>
  )
}
