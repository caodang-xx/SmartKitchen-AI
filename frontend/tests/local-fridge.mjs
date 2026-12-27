import test from 'node:test'
import assert from 'node:assert/strict'
import {guestPlan} from '../src/menuLogic.ts'
const run = amount=>{
  const lots=[{id:1,amount:3,expiry:null},{id:2,amount,expiry:'2026-12-31'},{id:3,amount:8,expiry:'2026-12-30'}]
    .map(l=>({...l,name:'Trứng',unit:'quả'}))
  const result=guestPlan({days:3,people:2,max_minutes:30,max_repeats:3,budget:null,avoid:[],personalize:false},
    [{name:'Trứng luộc',time:10,items:['Trứng'],amounts:[3],servings:2}],{Trứng:99},[],'2026-12-31',lots)
  assert.equal(lots[1].amount,amount)
  assert.deepEqual(result.ignored_lot_ids,[3])
  return result
}
test('use earliest expiry first, even across year end',()=>{
  assert.deepEqual(run(3).meals.map(m=>m.items[0].buy),[0,0,3])
})
test('expired surplus is reported and cannot feed later meals',()=>{
  const r=run(10)
  assert.equal(r.expiring_unused[0].remaining,7)
  assert.equal(r.estimated_vnd,9000)
})

test('expiry preference breaks ties only within the menu and never increases cost',()=>{
  const tomato={name:'Cà chua',items:['Cà chua'],amounts:[100],time:20,servings:2}
  const egg={name:'Trứng',items:['Trứng'],amounts:[1],time:10,servings:2}
  const pick=(on,expiry,amount=100)=>guestPlan(
    {days:1,people:2,max_minutes:30,max_repeats:1,budget:null,avoid:[],personalize:false,prioritize_expiry:on},
    [egg,tomato],{Trứng:1},[],'2026-12-31',[{name:'Cà chua',amount,unit:'g',expiry,id:1}]
  ).meals[0].dish
  assert.equal(pick(true,'2026-12-31'),tomato.name)
  assert.equal(pick(false,'2026-12-31'),egg.name)
  assert.equal(pick(true,'2027-01-01'),egg.name)
  assert.equal(pick(true,'2026-12-31',10),egg.name)
})
