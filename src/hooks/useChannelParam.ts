// The release channel a page shows (all, stable only or dev only), kept in the URL as
// ?channel=dev so a link opens on it. The flasher and the changelog use the same parameter.
import { useQueryParam } from './useQueryParam'
import { CHANNEL_FILTERS, type ChannelFilter } from '../utils/flasherUtils'

export function useChannelParam(): [ChannelFilter, (channel: ChannelFilter) => void] {
  const [value, set] = useQueryParam('channel', 'all')
  const channel = (CHANNEL_FILTERS as string[]).includes(value) ? value as ChannelFilter : 'all'
  return [channel, set]
}
