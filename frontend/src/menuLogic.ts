import type { Dish } from './catalog'
import { assess, fits, type Stock } from './planner.ts'

export type Settings = {
  prioritize_expiry?: boolean
  days: number
  people: number
  max_minutes: number
  max_repeats: number
  budget: number | null
  avoid: string[]
  personalize: boolean
}
type Item = { name: string; unit: string; amount: number; buy: number }
type Purchase = Omit<Item, 'buy'> & { cost: number | null }
export type Meal = {
  date: string
  dish: string
  minutes: number
  items: Item[]
  confirmation?: string
  cooked?: boolean
}
export type Schedule = {
  expiring_unused?: {lot_id:number; name:string;unit:string;remaining:number;expiry:string}[]
  meals: Meal[]
  shopping: Purchase[]
  estimated_vnd: number | null
  ignored_lot_ids: number[]
  optimal: boolean
}
export type MenuState = {
  settings: Settings
  result?: Schedule
  stale?: boolean
  inventory?: string
}

// Guest estimates use only explicitly entered amounts and choose one meal at a time.
export function guestPlan(
  settings: Settings,
  dishes: Dish[],
  stock: Stock,
  liked: string[],
  today: string,
  lots: import("./api").Lot[] = [],
): Schedule {
  const remaining = { ...stock }
  const batches = lots.map(l=>({...l})).sort((a,b)=>(a.expiry??'9999').localeCompare(b.expiry??'9999'))
  const tracked = new Set(batches.map(l=>l.name))
  const meals: Meal[] = []
  const cart = new Map<string, Purchase>()
  let total: number | null = 0
  const end = new Date(today + 'T00:00:00Z')
  end.setUTCDate(end.getUTCDate() + settings.days - 1)
  const lastDay = end.toISOString().slice(0, 10)
  for (let day = 0; day < settings.days; day++) {
    const date = new Date(today + 'T00:00:00Z')
    date.setUTCDate(date.getUTCDate() + day)
    const cookingDay=date.toISOString().slice(0,10)
    const usable=batches.filter(l=>!l.expiry || l.expiry>=cookingDay)
    for(const name of tracked) remaining[name]=0
    for(const l of usable) remaining[l.name]=(remaining[l.name]??0)+l.amount
    const budget: number | null = settings.budget === null ? null : settings.budget - (total ?? 0)
    const coverage = (d: Dish) => d.items.reduce((sum,name,i) => sum + Math.min(1, (remaining[name] ?? 0) / Math.max(1, d.amounts[i] * settings.people / d.servings)), 0) / Math.max(1,d.items.length)
    const options: { dish: Dish; plan: ReturnType<typeof assess>; liked: boolean; expiry: string }[] = dishes
      .filter(
        (d) =>
          d.time <= settings.max_minutes &&
          meals.filter((m) => m.dish === d.name).length < settings.max_repeats,
      )
      .map((d) => ({
        dish: d,
        plan: assess(d, settings.people, Object.keys(remaining), remaining, true),
        expiry: settings.prioritize_expiry
          ? usable.find(l => l.amount > 0 && l.expiry && l.expiry <= lastDay && d.items.includes(l.name))?.expiry ?? '9999'
          : '9999',
        liked: settings.personalize && liked.includes(d.name),
      }))
      .filter((o) => fits(o.plan, budget, settings.avoid))
      .sort(
        (a, b) =>
          (budget === null ? coverage(b.dish) - coverage(a.dish) : 0) ||
          (a.plan.cost ?? Infinity) - (b.plan.cost ?? Infinity) ||
          a.expiry.localeCompare(b.expiry) ||
          Number(b.liked) - Number(a.liked) ||
          a.dish.time - b.dish.time,
      )
    if (!options.length)
      throw Error('Chưa ghép đủ món. Thử tăng ngân sách, thời gian hoặc số lần lặp.')
    const { dish, plan } = options[0]

    const items = plan.lines.map((line) => {
      const { name, need, unit, gap, cost } = line
      const buy = gap ?? need
      remaining[name] = Math.max(0, (remaining[name] ?? 0) - need)
      let left=need
      for (const l of usable) {
        if(l.name!==name || !left) continue
        const used=Math.min(left,l.amount)
        l.amount-=used
        left-=used
      }
      if (buy > 0) {
        const prev = cart.get(name)
        cart.set(name, {
          name,
          unit,
          amount: (prev?.amount ?? 0) + buy,
          cost: prev?.cost === null || cost === null ? null : (prev?.cost ?? 0) + cost,
        })
      }
      return { name, unit, amount: need, buy }
    })
    meals.push({
      date: date.toISOString().slice(0, 10),
      dish: dish.name,
      minutes: dish.time,
      items,
    })
    total = total === null || plan.cost === null ? null : total + plan.cost
  }
  return {
    meals,
    shopping: [...cart.values()],
    estimated_vnd: total,
    ignored_lot_ids: batches.filter(l=>l.expiry && l.expiry<today).map(l=>l.id!),
    expiring_unused:batches.filter(l=>l.amount && l.expiry && l.expiry>=today && l.expiry<=meals.at(-1)!.date)
      .map(l=>({lot_id:l.id!,name:l.name,remaining:l.amount,unit:l.unit,expiry:l.expiry!})),
    optimal: false,
  }
}

export const menuPrefix = 'Thực đơn · '
export function menuList(result: Schedule) {
  return result.shopping.map(
    (i) => menuPrefix + i.name + ' ' + i.amount.toLocaleString('vi-VN') + ' ' + i.unit,
  )
}
