import test from 'node:test'
import assert from 'node:assert/strict'
import { boxes } from '../public/boxes51.js'
import names from '../../ai/v5-names.json' with {type:'json'}
import old from '../../ai/v3-validation.json' with {type:'json'}
test('v5 preserves class order and adds nine',()=>{
  assert.deepEqual(names.slice(0,30),old.names_by_id)
  assert.equal(names.length,39)
})
for(const classes of [30,39]) test('remove duplicates, ignore padding and unpad coordinates '+classes,()=>{
  const data=new Float32Array((classes+4)*8400)
  function add(i,x,y,s,id=0){
    ;[x,y,80,80].forEach((v,k)=>data[k*8400+i]=v)
    data[(4+id)*8400+i]=s
  }
  add(0,80,200,.95)
  add(1,81,201,.8)
  add(2,400,320,.75)
  add(3,400,24,.9)
  add(4,480,400,.24)
  add(5,550,380,.5,classes-1)
  const found=boxes(data,[1,classes+4,8400],classes,640,320)
  assert.deepEqual(found.map(h=>h.id),[0,0,classes-1])
  assert.equal(found[0].y1,0)
  assert.equal(found[0].y2,.25)
  assert.throws(()=>boxes(data,[1,4,8400],classes,640,320))
})
