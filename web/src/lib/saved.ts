import { useEffect, useState } from 'react'

const KEY = 'bodimhub:saved'
const read = (): string[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}

/** Saved listing ids, kept in localStorage and synced across components. */
export function useSaved() {
  const [ids, setIds] = useState<string[]>(read)
  useEffect(() => {
    const sync = () => setIds(read())
    addEventListener('bodimhub:saved', sync)
    return () => removeEventListener('bodimhub:saved', sync)
  }, [])
  const toggle = (id: string) => {
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage unavailable */ }
    setIds(next)
    dispatchEvent(new Event('bodimhub:saved'))
  }
  return { ids, has: (id: string) => ids.includes(id), toggle }
}
