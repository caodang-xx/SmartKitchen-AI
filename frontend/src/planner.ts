import type { Dish } from './catalog'
export type Stock = Record<string, number | null>
export type Batch = { name: string; amount: number; unit: string; expiry: string | null }
export const unit = (name: string) => (name === 'Trứng' ? 'quả' : 'g')
// Illustrative retail prices in VND per kilogram, except eggs (per egg).
const prices = new Map(
  Object.entries({
    'Cá': 100000,
    'Sả': 35000,
    'Dứa': 25000,
    'Giá đỗ': 22000,
    'Bún': 18000,
    'Dưa chuột': 22000,
    Trứng: 3000,
    'Cà chua': 20000,
    'Thịt lợn': 120000,
    'Thịt gà': 90000,
    Tôm: 180000,
    'Hành lá': 40000,
    'Đậu phụ': 35000,
    Tỏi: 70000,
    'Cà rốt': 25000,
    'Bắp cải': 16000,
    'Cải xanh': 25000,
    'Rau muống': 24000,
    'Bí đỏ': 18000,
    Gừng: 55000,
    Nấm: 85000,
    'Bầu': 18000,
    'Mướp đắng': 32000,
    'Củ cải': 20000,
    'Cà tím': 24000,
    'Chanh': 40000,
    'Đậu cô ve': 35000,
    'Thịt bò': 250000,
    'Hành tây': 30000,
    'Bông cải xanh': 55000,
    'Súp lơ trắng': 40000,
    'Khoai tây': 27000,

  }),
)
export function availableStock(lots: Batch[], today: string) {
  const result: Stock = Object.create(null)
  for (const { name, amount, unit: u, expiry } of lots) {
    if (expiry && expiry < today) continue
    if (u !== unit(name)) {
      result[name] = null
      continue
    }
    if (result[name] !== null) result[name] = (result[name] ?? 0) + amount
  }
  return result
}
export const money = (value: number) => value.toLocaleString('vi-VN') + ' đ'
export function assess(
  dish: Dish,
  people: number,
  selected: string[],
  stock: Stock,
  roundUp = false,
) {
  const lines = dish.items.map((name, i) => {
    const u = unit(name)
    const raw = (dish.amounts[i] * people) / dish.servings
    const need = roundUp || u === 'quả' ? Math.ceil(raw) : Math.round(raw * 100) / 100
    const have = selected.includes(name)
      ? Object.hasOwn(stock, name)
        ? stock[name]
        : undefined
      : 0
    // Quick picks assume enough stock. Unconvertible inventory needs confirmation.
    const gap = have === null ? null : Math.max(0, Math.round((need - (have ?? need)) * 100) / 100)
    const price = prices.get(name)
    const cost =
      gap === 0
        ? 0
        : gap === null || price === undefined
          ? null
          : Math.ceil((gap * price) / (u === 'g' ? 1000 : 1))
    return { name, need, have, gap, cost, unit: u }
  })
  const missing = lines.filter((l) => l.gap !== 0)
  const cost = lines.some((l) => l.cost === null)
    ? null
    : lines.reduce((sum, l) => sum + (l.cost ?? 0), 0)
  const assumed = lines.some((l) => l.have === undefined)
  const uncertain = lines.some((l) => l.gap === null)
  const status = uncertain
    ? 'Cần kiểm tra đơn vị'
    : cost === null
      ? 'Chưa đủ giá'
      : missing.length
        ? 'Mua thêm khoảng ' + money(cost)
        : assumed
          ? 'Đủ loại nguyên liệu'
          : 'Đủ lượng cho ' + people + ' người'
  return { lines, missing, cost, assumed, uncertain, status }
}
export function fits(plan: ReturnType<typeof assess>, budget: number | null, avoid: string[]) {
  return (
    !plan.lines.some((l) => avoid.includes(l.name)) &&
    (budget === null || (plan.cost !== null && plan.cost <= budget))
  )
}
export const gapLabel = (line: ReturnType<typeof assess>['lines'][number]) =>
  line.gap === null
    ? 'Kiểm tra ' + line.name
    : line.name + ' ' + line.gap.toLocaleString('vi-VN') + ' ' + line.unit
