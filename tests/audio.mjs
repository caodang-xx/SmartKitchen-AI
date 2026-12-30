import assert from 'node:assert/strict'
import fs from 'node:fs'
let now=0,id=0
const tasks=new Map,playing=new Set,log=[]
global.performance={now:()=>now}
global.setTimeout=(fn,d)=>{tasks.set(++id,{fn,t:now+d});return id}
global.clearTimeout=i=>tasks.delete(i)
async function advance(t){
 const end=now+t
 while(tasks.size){
   assert.equal(tasks.size,1)
   const [i,{fn,t}]=tasks.entries().next().value
   if(t>end)break
   now=t;tasks.delete(i);await fn()
 }
 now=end
}
Math.random=()=>.5
const events={}
global.document={addEventListener(k,f){events[k]=f},querySelector(){return {getAnimations:()=>[{animationName:'chop',currentTime:1120}]}},hidden:false}
global.window={addEventListener(){},AudioContext:class{
 state='running'
 async decodeAudioData(data){return data}
 createBufferSource(){return {connect(){},disconnect(){},start(t,offset){playing.add(this);log.push([this.buffer,now,offset])},stop(){playing.delete(this)}}}
}}
global.fetch=async f=>({ok:true,arrayBuffer:()=>{assert(fs.statSync('./'+f).size>5000);return f.split('/').pop()}})
const s=await import('../js/sounds.mjs')
s.unlockKitchen()
for(const step of ['mince','chop','fry']){await s.playKitchen(step);await advance(3840)}
assert.deepEqual(log.map(x=>x[0]),['mince18.mp3','slice18.mp3','fry.mp3','cat18.mp3'])
assert.equal(log[0][2],.16)
assert.equal(log[3][1],10500)
s.kitchenMute(false)
assert(!playing.size&&!tasks.size)
await advance(90000)
s.kitchenMute(true)
await s.playKitchen('boil')
await advance(47500)
assert.equal(log.at(-1)[0],'cat18.mp3')
document.hidden=true;events.visibilitychange();assert(!playing.size&&!tasks.size)
document.hidden=false;await s.playKitchen('serve');assert.equal(tasks.size,0)
let p=s.playKitchen('mince');s.stopKitchen();await p;assert(!playing.size&&!tasks.size)
console.log('OK',log)
