import sample from './dishes.json'
export type Dish = (typeof sample)[number]
export const aliases: Record<string, string> = {
  'Thịt lợn': 'thịt heo',
  'Đậu phụ': 'đậu hũ',
  'Hành lá': 'hành hoa',
}
export const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').trim()

// Link each photograph to a recipe name, independent of API ordering.
const pictures: Record<string, string> = {
  'Tôm rang tỏi': '0-0',
  'Đậu sốt cà chua': '0-1',
  'Trứng chiên hành': '0-2',
  'Canh bí đỏ nấu tôm': '0-3',
  'Thịt rang tỏi': '1-0',
  'Cơm rang trứng': '1-1',
  'Canh trứng cà chua': '1-2',
  'Rau muống xào tỏi': '1-3',
  'Trứng xào cà chua': '2-0',
  'Gà xào gừng': '2-1',
  'Cháo gà': '2-2',
  'Bắp cải xào cà rốt': '2-3',
  'Canh bí đỏ thịt băm': '3-0',
  'Đậu phụ chiên mắm tỏi': '3-1',
  'Cơm rang rau củ': '3-2',
  'Nấm xào đậu phụ': '3-3',
  'Canh cải thịt băm': '4-0',
  'Cải xanh xào tỏi': '4-1',
  'Canh nấm đậu phụ': '4-2',
  'Bắp cải xào trứng': '4-3',
}
declare global {
  interface Window {
    kitchenImages?: Record<string, string>
  }
}
export function asset(path: string) {
  return window.kitchenImages?.[path] ?? path
}
export const photo = (name: string) =>
  pictures[name] ? asset('/food/' + pictures[name] + '.webp') : undefined
const order = [
  'Tôm rang tỏi',
  'Rau muống xào tỏi',
  'Đậu sốt cà chua',
  'Trứng chiên hành',
  ...Object.keys(pictures),
]
export function rank(dish: Dish) {
  const position = order.indexOf(dish.name)
  return position < 0 ? order.length : position
}
export function portion(dish: Dish, i: number, people: number) {
  const amount = (dish.amounts[i] * people) / dish.servings
  return dish.items[i] === 'Trứng' ? Math.ceil(amount) + ' quả' : amount.toLocaleString('vi-VN') + ' g'
}
