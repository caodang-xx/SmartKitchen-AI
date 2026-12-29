import test from 'node:test'
import assert from 'node:assert/strict'
import { splitScan } from '../src/scanReview.ts'
import { boxes } from '../public/boxes51.js'
const item = (name, top_confidence) => ({name,top_confidence})
test('thresholds and duplicate labels',()=>{
 const a=item('Tỏi',.25),b=item('Gừng',.15)
 assert.deepEqual(splitScan([item('Tỏi',.2),b,a,item('Bầu',.149)]),{primary:[a],review:[b]})
})
test('at most three optional labels, no automatic selection',()=>{
 const list=[.16,.24,.22,.23].map((s,i)=>item(String(i),s))
 assert.deepEqual(splitScan(list),{primary:[],review:[list[1],list[3],list[2]]})
})
test('invalid scores',()=>{
 assert.deepEqual(splitScan([item('A',NaN),item('B',Infinity),item('C',2)]),{primary:[],review:[]})
})
test('weak overlapping box cannot suppress strong hit, original default unchanged',()=>{
 const n=8400, data=new Float32Array(6*n)
 for(const [i,x] of [100,100,500].entries()){
   data[i]=x;data[n+i]=100;data[2*n+i]=data[3*n+i]=60
   data[(i?5:4)*n+i]=i?.2:.8
 }
 const decode=p=>boxes(data,[1,6,n],2,640,640,p).map(b=>b.id)
 assert.deepEqual(decode(),[0])
 assert.deepEqual(decode(.15),[0,1])
})
