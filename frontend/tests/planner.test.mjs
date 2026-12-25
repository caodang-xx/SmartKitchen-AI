import test from 'node:test'
import assert from 'node:assert/strict'
import { availableStock, assess, fits, gapLabel } from '../src/planner.ts'
const dish = { items: ['Trứng', 'Cà chua'], servings: 2, amounts: [3, 200] }
const tomato = (amount, expiry = null, unit = 'g') => ({ name: 'Cà chua', amount, expiry, unit })
test('sum matching lots, including today, excluding past expiry', () => {
  const stock = availableStock(
    [tomato(100), tomato(150, '2026-12-25'), tomato(500, '2026-12-24')],
    '2026-12-25',
  )
  assert.equal(stock['Cà chua'], 250)
  const plan = assess(dish, 4, dish.items, { ...stock, Trứng: 6 })
  assert.equal(plan.cost, 3000)
  assert.deepEqual(plan.missing.map(gapLabel), ['Cà chua 150 g'])
  assert.ok(fits(plan, 3000, []))
  assert.ok(!fits(plan, 2999, []))
  assert.ok(!fits(plan, null, ['Trứng']))
})
test('round eggs up, handle zero and unknown quantity separately', () => {
  assert.equal(assess(dish, 1, [], {}).lines[0].need, 2)
  assert.equal(assess(dish, 2, dish.items, { Trứng: 0 }).cost, 9000)
  assert.ok(assess(dish, 2, dish.items, {}).assumed)
  assert.ok(fits(assess(dish, 2, dish.items, { Trứng: 3, 'Cà chua': 200 }), 0, []))
})
test('unconvertible units and absent prices cannot pass a budget', () => {
  const stock = availableStock([tomato(2, null, 'hộp'), tomato(30)], '2026-12-25')
  const plan = assess(dish, 2, dish.items, stock)
  assert.ok(plan.uncertain)
  assert.equal(plan.cost, null)
  assert.ok(!fits(plan, 1000000, []))
  const unknown = assess({ ...dish, items: ['Trứng', 'Cơm'] }, 2, [], {})
  assert.equal(unknown.cost, null)
  assert.ok(!fits(unknown, 999999, []))
  assert.ok(fits(unknown, null, []))
})
