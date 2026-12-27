import type { Lot } from './api'
import { unit } from './planner.ts'

type Portion = Pick<Lot, 'name'|'unit'|'amount'>

export function consume(lots: Lot[], items: Portion[], today: string) {
  const next = lots.map(l => ({...l}))
  const ordered = [...next].sort((a,b) => (a.expiry ?? '9999').localeCompare(b.expiry ?? '9999'))
  const missing: string[] = []
  for (const item of items) {
    let left = item.amount
    if (!Number.isSafeInteger(left) || left <= 0) throw Error('Sai lượng cần dùng')
    for (const lot of ordered) {
      if (lot.name !== item.name || lot.unit !== item.unit || (lot.expiry && lot.expiry < today)) continue
      const used = Math.min(left, lot.amount)
      lot.amount -= used
      left -= used
      if (!left) break
    }
    if (left) missing.push(item.name + ' ' + left + ' ' + item.unit)
  }
  return {missing, next: missing.length ? lots : next.filter(l => l.amount > 0)}
}

export function restoreLots(text: string, allowed: string[]): Lot[] {
  const data = JSON.parse(text)
  if (data?.format !== 'SmartKitchen-fridge-1' || !Array.isArray(data.lots) ||
      !data.lots.length || data.lots.length > 5000) throw Error()
  const ids = new Set<number>()
  return data.lots.map(({id,name,amount,unit:u,expiry}:Lot) => {
    if (!id || !Number.isSafeInteger(id) || id < 1 || id >= Number.MAX_SAFE_INTEGER-10000 ||
        ids.has(id) || !allowed.includes(name) || u !== unit(name) ||
        !Number.isSafeInteger(amount) || amount < 1 || amount > 1000000 ||
        (expiry !== null && (typeof expiry !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(expiry) ||
        new Date(expiry).toISOString().slice(0,10) !== expiry))) throw Error()
    ids.add(id)
    return {id,name,amount,unit:u,expiry}
  })
}
