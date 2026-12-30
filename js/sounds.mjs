const buffers=new Map()
let ctx,current,cat,version=0,enabled=true
let timer,started,remaining=8000+Math.random()*5000
try{enabled=localStorage.getItem('sk-sounds')!=='off'}catch{}
export function soundEnabled(){return enabled}
async function load(key){
 if(!buffers.has(key)){
   buffers.set(key,fetch('./assets/audio/'+key+'.mp3').then(r=>{
     if(!r.ok)throw Error('Audio unavailable')
     return r.arrayBuffer()
   }).then(bytes=>ctx.decodeAudioData(bytes)).catch(e=>{buffers.delete(key);throw e}))
 }
 return buffers.get(key)
}
export function unlockKitchen(){
 if(!enabled)return
 try{
   ctx??=new (window.AudioContext||window.webkitAudioContext)()
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
   for(const key of ['slice18','mince18','cat18'])load(key).catch(()=>{})
 }catch{}
}
export function kitchenMute(on){
 enabled=on
 try{localStorage.setItem('sk-sounds',on?'on':'off')}catch{}
 if(on)unlockKitchen()
 else stopKitchen()
}
export function stopKitchen(){
 version++
 if(timer!==undefined){
   clearTimeout(timer)
   remaining=Math.max(0,remaining-(performance.now()-started))
   timer=undefined
 }
 for(const source of [current,cat])if(source){
   try{source.stop()}catch{}
   source.disconnect()
 }
 current=cat=undefined
}
export function soundName(motion){
 if(/^serve/.test(motion))return 'serve'
 if(/wash|water|clean|rinse/.test(motion))return 'wash'
 if(motion==='mince')return 'mince18'
 if(/chop|peel|grate|cut|slice|trim/.test(motion))return 'slice18'
 if(/Soup|boil|simmer|steam|blanch|broth/.test(motion))return 'boil'
 if(/whisk|sauce|salt|mix|toss|herbs|roll|fluff|season|dry|marinate|crack/.test(motion))return 'mix'
 return 'fry'
}
function active(ticket){return ticket===version&&enabled&&!document.hidden&&ctx}
function start(audio,offset=0){
 const source=ctx.createBufferSource()
 source.buffer=audio
 source.connect(ctx.destination)
 source.start(0,offset)
 return source
}
// Count only time spent watching active steps. Never stack timers across scenes.
function scheduleCat(ticket){
 started=performance.now()
 timer=setTimeout(async()=>{
   timer=undefined
   if(!active(ticket))return
   remaining=35000+Math.random()*25000
   try{
     const audio=await load('cat18')
     if(!active(ticket))return
     cat=start(audio)
   }catch{}
   if(active(ticket))scheduleCat(ticket)
 },remaining)
}
export async function playKitchen(motion){
 stopKitchen()
 if(!active(version))return
 const key=soundName(motion),ticket=version
 if(key!=='serve')scheduleCat(ticket)
 try{
   const audio=await load(key)
   if(!active(ticket))return
   // Four strokes per 3.84s scene. Align to the blade even after a slow download or resume.
   const blade=key==='slice18'||key==='mince18'
   const anim=blade&&document.querySelector('.film .cut-knife')?.getAnimations?.().find(a=>a.animationName==='chop')
   const offset=anim?((anim.currentTime||0)%960)/1000:0
   current=start(audio,offset)
 }catch{}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopKitchen()})
window.addEventListener('pagehide',stopKitchen)
