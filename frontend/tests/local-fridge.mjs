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
