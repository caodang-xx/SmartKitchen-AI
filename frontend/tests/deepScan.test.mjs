import test from 'node:test'
import assert from 'node:assert/strict'
import {additions,deepNames} from '../src/deepScan.ts'
test('only unique specialist suggestions, never overwrite current ingredients',()=>{
  const items=['Bầu','Củ cải','Củ cải','Cà rốt','Khoai tây','Mướp đắng'].map((name,i)=>({name,top_confidence:[.9,.25,.3,.95,.24,NaN][i]}))
  assert.deepEqual(additions(items,['bầu'],s=>s.toLowerCase()),[items[1]])
  assert.equal(deepNames[30],'Củ cải')
  assert.equal(deepNames[3],'Mướp đắng')
})
