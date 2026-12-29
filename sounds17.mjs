const buffers=new Map()
let ctx,current,version=0,enabled=true
try{enabled=localStorage.getItem('sk-sounds')!=='off'}catch{}
export function soundEnabled(){return enabled}
export function unlockKitchen(){
 if(!enabled)return
 try{
   ctx??=new (window.AudioContext||window.webkitAudioContext)()
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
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
 if(current){try{current.stop()}catch{}current.disconnect();current=null}
}
export function soundName(motion){
 if(/^serve/.test(motion))return 'serve'
 if(/wash|water|clean|rinse/.test(motion))return 'wash'
 if(/chop|mince|peel|grate|cut|slice|trim|crack/.test(motion))return 'chop'
 if(/Soup|boil|simmer|steam|blanch|broth/.test(motion))return 'boil'
 if(/whisk|sauce|salt|mix|toss|herbs|roll|fluff|season|dry|marinate/.test(motion))return 'mix'
 return 'fry'
}
export async function playKitchen(motion){
 stopKitchen()
 if(!enabled||document.hidden||!ctx)return
 const key=soundName(motion),ticket=version
 try{
   if(!buffers.has(key))buffers.set(key,fetch('./audio/'+key+'.mp3').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(bytes=>ctx.decodeAudioData(bytes)))
   const audio=await buffers.get(key)
   if(ticket!==version||document.hidden||!enabled)return
   const sound=ctx.createBufferSource()
   sound.buffer=audio
   sound.connect(ctx.destination)
   current=sound
   sound.start()
 }catch{buffers.delete(key)}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopKitchen()})
window.addEventListener('pagehide',stopKitchen)
