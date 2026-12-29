import { useState, useEffect } from 'react'
function load(key: string, initial: string[], account: string) {
  try {
    const data = JSON.parse((account ? sessionStorage : localStorage).getItem(key) ?? 'null')
    if (Array.isArray(data)) return data.filter((x): x is string => typeof x === 'string')
  } catch {
    /* Keep in memory. */
  }
  return initial
}
export function useSaved(key: string, initial: string[], account = '') {
  const scope = account ? key + ':' + account : key
  const [state, set] = useState(() => ({ scope, values: load(scope, initial, account) }))
  if (scope !== state.scope) set({ scope, values: load(scope, initial, account) })
  useEffect(() => {
    if (scope !== state.scope) return
    try {
      ;(account ? sessionStorage : localStorage).setItem(state.scope, JSON.stringify(state.values))
    } catch {
      /* Private window. */
    }
  }, [state, scope, account])
  function replace(values: string[]) {
    set({ scope, values })
  }
  function toggle(item: string) {
    set((prev) => ({
      scope,
      values: prev.values.includes(item)
        ? prev.values.filter((x) => x !== item)
        : [...prev.values, item],
    }))
  }
  return { values: state.values, toggle, replace, clear: () => replace([]) }
}
