import {combined} from './dist/combined-v2.mjs'
import assert from 'node:assert/strict'
const a='Đậu cô ve',b='Mướp đắng'
const item=(name,top_confidence=.65)=>({name,top_confidence})
const run=async(map,existing=[],abort=false)=>{
 let calls=[]
 const ctrl=new AbortController()
 const result=await combined({signal:ctrl.signal,progress:()=>{},canonical:x=>x.toLowerCase(),existing,scan:async id=>{
 calls.push(id)
 if(abort)ctrl.abort()
 if(!map[id])throw Error('failed')
 return {suggestions:map[id]}
 }})
 return [calls,result.suggestions.map(x=>x.name),result.failures]
}
assert.deepEqual(await run({v5a:[item(a)],core13:[item(b)]}),[['v5a','core13'],[a,b],[]])
assert.deepEqual(await run({core20:[item(a)],core13:[item(b)]}),[['v5a','core20','core13'],[a,b],['39 nguyên liệu']])
assert.deepEqual(await run({},[item(a),item(b)]),[[],[],[]])
assert.deepEqual(await run({core13:[item(b)]},[item(a)]),[['core13'],[b],[]])
assert.deepEqual(await run({v5a:[item(a,.2)],core20:[item(a)],core13:[item(b,.24)]}),[['v5a','core20','core13'],[a],[]])
assert.deepEqual(await run({v5a:[item('Cà rốt')],core13:[item('Cà rốt')]}),[['v5a','core20','core13'],['Cà rốt'],[a]])
await assert.rejects(run({},[],true),{name:'AbortError'})
console.log('7 tests passed')
