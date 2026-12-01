// The visible search field of the home and 404 pages. It looks like a field and opens the command
// palette, where the typing happens (the same one Ctrl+K and "/" open).
import { useLang } from '../../hooks/useLang'
import { openSearch } from './searchBus'

export default function SearchField() {
  const { t } = useLang()
  return (
    <button type="button" className="search-field" aria-haspopup="dialog" onClick={openSearch}>
      <svg className="search-field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" />
      </svg>
      <span className="search-field-text">{t('palette_placeholder')}</span>
      <kbd className="search-field-key" aria-hidden="true">/</kbd>
    </button>
  )
}
