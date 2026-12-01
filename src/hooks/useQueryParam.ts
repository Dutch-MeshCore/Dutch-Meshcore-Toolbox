// One value of the URL query ("#/cli-wiki?variant=dmc-mqtt"), so a view can be shared and survives a reload.
// The default value is not written to the URL; changing a value replaces the history entry instead of
// adding one, so the Back button does not step through every keystroke.
import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

export function useQueryParam(key: string, fallback = ''): [string, (value: string) => void] {
  const [params, setParams] = useSearchParams()
  const value = params.get(key) ?? fallback

  const set = useCallback((next: string) => {
    setParams((prev) => {
      const out = new URLSearchParams(prev)
      if (next === '' || next === fallback) out.delete(key)
      else out.set(key, next)
      return out
    }, { replace: true })
  }, [key, fallback, setParams])

  return [value, set]
}
