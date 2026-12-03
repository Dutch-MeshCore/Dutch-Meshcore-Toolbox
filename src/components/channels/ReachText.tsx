import { useLang } from '../../hooks/useLang'

/** "35 countries · 1,457 scopes": how far a channel reaches, in one line. */
export default function ReachText({ countries, scopes }: { countries: number; scopes: number }) {
  const { t } = useLang()
  const parts: string[] = []
  if (countries) {
    parts.push(countries === 1 ? t('reach_country_one') : t('reach_countries').replace('{n}', countries.toLocaleString()))
  }
  if (scopes) {
    parts.push(scopes === 1 ? t('reach_scope_one') : t('reach_scopes').replace('{n}', scopes.toLocaleString()))
  }
  return <>{parts.join(' · ')}</>
}
