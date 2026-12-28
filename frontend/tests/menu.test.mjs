import test from 'node:test'
import assert from 'node:assert/strict'
import { guestPlan, menuList } from '../src/menuLogic.ts'
const settings = {
  days: 3,
  people: 2,
  max_minutes: 30,
  budget: 18000,
  avoid: [],
  max_repeats: 3,
  personalize: false,
}
const eggs = { name: 'Trứng chiên', time: 10, items: ['Trứng'], amounts: [3], servings: 2 }
const run = (patch = {}, dishes = [eggs], likes = []) =>
  guestPlan({ ...settings, ...patch }, dishes, { Trứng: 3 }, likes, '2026-12-31')
test('guest menu shares stock, crosses years and merges purchases', () => {
  const plan = run()
  assert.equal(plan.meals.at(-1).date, '2027-01-02')
  assert.deepEqual(
    plan.meals.map((m) => m.items[0].buy),
    [0, 3, 3],
  )
  assert.deepEqual(menuList(plan), ['Thực đơn · Trứng 6 quả'])
  assert.equal(plan.estimated_vnd, 18000)
})
test('constraints are applied to the whole menu', () => {
  for (const patch of [
    { max_minutes: 9 },
    { budget: 17999 },
    { avoid: ['Trứng'] },
    { max_repeats: 2 },
  ])
    assert.throws(() => run(patch))
})
test('unknown price is not free', () => {
  const rice = { ...eggs, items: ['Cơm'] }
  assert.throws(() => run({}, [rice]))
  assert.equal(run({ budget: null }, [rice]).estimated_vnd, null)
})
test('favoring saved dishes does not overspend', () => {
  const alt = { ...eggs, name: 'Trứng hấp' }
  const pick = () => run({ days: 1, personalize: true }, [eggs, alt], [alt.name]).meals[0].dish
  assert.equal(pick(), alt.name)
  alt.amounts = [5]
  assert.equal(pick(), eggs.name)
})
test('use scanned stock first without a budget, keep constrained menus affordable',()=>{
  const bitter={name:'Mướp đắng xào trứng',time:15,items:['Mướp đắng','Trứng','Hành lá'],amounts:[220,3,10],servings:2}
  const cheap={...eggs, amounts:[1]}
  const menu=budget=>guestPlan({...settings,days:1,budget},[cheap,bitter],{'Mướp đắng':300},[],'2026-12-28')
  assert.equal(menu(null).meals[0].dish,bitter.name)
  assert.equal(menu(3000).meals[0].dish,cheap.name)
})
