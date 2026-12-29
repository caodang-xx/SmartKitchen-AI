import test from 'node:test'
import assert from 'node:assert/strict'
import { consume, restoreLots } from '../src/localInventory.ts'

const today = '2026-12-27'
const lots = [null, '2026-12-26', today, '2027-01-01'].map((expiry,id) =>
  ({name:'Trứng', id:id+1, unit:'quả', amount:2, expiry}))
const need = {...lots[0],amount:3}
test('use today first, then later expiry, preserving undated and expired lots',()=>{
  const before = structuredClone(lots)
  const r = consume(lots,[need],today)
  assert.deepEqual(r.next,[lots[0],lots[1],{...lots[3],amount:1}])
  assert.deepEqual(lots,before)
})
test('nothing deducted when another item is missing',()=>{
  const r=consume(lots,[need,{name:'Tôm',amount:100,unit:'g'}],today)
  assert.equal(r.next,lots)
  assert.deepEqual(r.missing,['Tôm 100 g'])
})
test('no expired lots or incompatible units counted',()=>{
  assert.deepEqual(consume(lots,[{...need,amount:7}],today).missing,['Trứng 1 quả'])
  assert.equal(consume(lots,[{...need,unit:'g'}],today).next,lots)
})
const restore = lots => restoreLots(JSON.stringify({format:'SmartKitchen-fridge-1',lots}),['Trứng'])
test('round trip fridge',()=>assert.deepEqual(restore(lots),lots))
test('reject malformed backups before replacing inventory',()=>{
  for(const data of [[],[need,need], [null],...[{amount:-1},{amount:1.1},{expiry:'2026-02-30'},{unit:'g'},{name:'fake'}].map(p=>[{...need,...p}])])
    assert.throws(()=>restore(data))
  assert.throws(()=>restoreLots('{}',[]))
})
