import { useState, useMemo, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Channel, FilterState, SortField, SortDir } from '../types'
import { localTier } from '../utils/channelReach'

const LS_SORT    = 'meshcore-sort'
const LS_SORTDIR = 'meshcore-sortdir'

function sortChannels(arr: Channel[], sortBy: SortField, sortDir: SortDir): Channel[] {
  const d = sortDir === 'asc' ? 1 : -1
  return [...arr].sort((a, b) => {
    // Default view: local first. Dutch-only channels, then mostly-Dutch ones, then
    // global channels that merely include NL, then the rest; most recently active
    // first within each tier.
    if (sortBy === 'nl_activity') {
      const da = localTier(a.scopes)
      const db = localTier(b.scopes)
      if (da !== db) return da - db
      const la = a.last_seen || '', lb = b.last_seen || ''
      return la !== lb ? lb.localeCompare(la) : a.channel.localeCompare(b.channel)
    }
    if (sortBy === 'message_amount') {
      const na = a.message_amount ?? -1
      const nb = b.message_amount ?? -1
      return na !== nb ? d * (na - nb) : a.channel.localeCompare(b.channel)
    }
    // Scopes sort by reach (how many scopes), not by the first scope's name.
    if (sortBy === 'scope') {
      const na = a.scopes?.length ?? 0
      const nb = b.scopes?.length ?? 0
      return na !== nb ? d * (na - nb) : a.channel.localeCompare(b.channel)
    }
    let va = '', vb = ''
    switch (sortBy) {
      case 'alpha':       va = a.channel;              vb = b.channel;              break
      case 'country':     va = a.country     || '';    vb = b.country     || '';    break
      case 'region':      va = a.region      || '';    vb = b.region      || '';    break
      case 'last_seen':   va = a.last_seen   || '';    vb = b.last_seen   || '';    break
    }
    const cmp = va.localeCompare(vb, undefined, { sensitivity: 'base' })
    return cmp !== 0 ? d * cmp : a.channel.localeCompare(b.channel)
  })
}

/** The URL query name of each filter. */
const QUERY_KEYS: Record<keyof FilterState, string> = {
  search: 'q', region: 'region', scope: 'scope', country: 'country', onlyScoped: 'scoped', minMessages: 'min',
}

export function useChannelView(allChannels: Channel[]) {
  // The filters live in the URL (#/channel-browser?q=amsterdam&region=NH&scoped=1), so a filtered view can be
  // shared and survives a reload. A filter that is off is not written.
  const [params, setParams] = useSearchParams()
  const filters = useMemo<FilterState>(() => ({
    search: params.get('q') ?? '',
    region: params.get('region') ?? '',
    scope: params.get('scope') ?? '',
    country: params.get('country') ?? '',
    onlyScoped: params.get('scoped') === '1',
    minMessages: Math.max(0, parseInt(params.get('min') ?? '', 10) || 0),
  }), [params])
  const [sortBy, setSortByRaw]   = useState<SortField>(() => (localStorage.getItem(LS_SORT) as SortField) || 'nl_activity')
  const [sortDir, setSortDirRaw] = useState<SortDir>(() => (localStorage.getItem(LS_SORTDIR) as SortDir) || 'asc')

  const setFilter = useCallback(<K extends keyof FilterState>(key: K, val: FilterState[K]) => {
    setParams(prev => {
      const next = new URLSearchParams(prev)
      const name = QUERY_KEYS[key]
      const text = typeof val === 'boolean' ? (val ? '1' : '') : String(val === 0 ? '' : val)
      if (text === '') next.delete(name)
      else next.set(name, text)
      return next
    }, { replace: true })
  }, [setParams])

  const clearFilters = useCallback(() => {
    setParams(prev => {
      const next = new URLSearchParams(prev)
      for (const name of Object.values(QUERY_KEYS)) next.delete(name)
      return next
    }, { replace: true })
  }, [setParams])

  const setSort = useCallback((field: SortField) => {
    setSortByRaw(prev => {
      const next = prev === field ? field : field
      localStorage.setItem(LS_SORT, next)
      return next
    })
    setSortDirRaw(prev => {
      const next = sortBy === field ? (prev === 'asc' ? 'desc' : 'asc') : 'asc'
      localStorage.setItem(LS_SORTDIR, next)
      return next
    })
  }, [sortBy])

  /** Set field and direction at once (the sort dropdown), not the column toggle. */
  const setSortExact = useCallback((field: SortField, dir: SortDir) => {
    localStorage.setItem(LS_SORT, field)
    localStorage.setItem(LS_SORTDIR, dir)
    setSortByRaw(field)
    setSortDirRaw(dir)
  }, [])

  const isFiltered = Object.values(filters).some(v => v !== '' && v !== false && v !== 0)

  const filtered = useMemo(() => {
    const { search, region, scope, country, onlyScoped, minMessages } = filters
    const q = search.trim().toLowerCase()
    const base = allChannels.filter(c => {
      if (onlyScoped && !c.scopes?.length)              return false
      if (region     && !(c.regions||[]).includes(region))   return false
      if (scope      && !(c.scopes||[]).includes(scope))     return false
      if (country    && !(c.countries||[]).includes(country)) return false
      if (minMessages > 0 && (c.message_amount ?? 0) < minMessages) return false
      if (q) {
        const hay = [
          c.channel, c.country, c.region,
          (c.countries||[]).join(' '), (c.regions||[]).join(' '), (c.scopes||[]).join(' '),
          c.last_sender, c.last_message,
        ].join(' ').toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    return sortChannels(base, sortBy, sortDir)
  }, [allChannels, filters, sortBy, sortDir])

  return { filtered, filters, setFilter, clearFilters, isFiltered, sortBy, sortDir, setSort, setSortExact }
}
