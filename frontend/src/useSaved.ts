import { useState, useEffect } from 'react'
export function useSaved(key: string, initial: string[]) {
  const [values, set] = useState<string[]>(() => {
    try {
      const data = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (Array.isArray(data)) return data.filter((x) => typeof x === 'string')
    } catch {
      /* Storage may be unavailable in a private window. */
    }
    return initial
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(values))
    } catch {
      /* Keep in memory. */
    }
  }, [key, values])
  function toggle(item: string) {
    set((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]))
  }
  return { values, toggle, replace: set, clear: () => set([]) }
}
