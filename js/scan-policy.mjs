export const smallImage=(w,h)=>Math.min(w,h)<360||Math.max(w,h)<480
export function windowsFor(w,h){
 if(Math.max(w,h)<900||Math.min(w,h)<480)return []
 const cw=Math.round(w*.66),ch=Math.round(h*.66)
 return [0,w-cw].flatMap(x=>[0,h-ch].map(y=>[x,y,cw,ch]))
}
export function mergeTiles(base,tiles,w,h){
 const known=new Set(base.filter(b=>b.score>=.25).map(b=>b.id))
 const extra=new Map()
 for(const {rect:[x,y,cw,ch],hits} of tiles)for(const b of hits){
  if(known.has(b.id)||b.score<.45||b.score<=(extra.get(b.id)?.score??0))continue
  if((x&&b.x1<.015)||(y&&b.y1<.015)||(x+cw<w&&b.x2>.985)||(y+ch<h&&b.y2>.985))continue
  extra.set(b.id,{...b,tile:true,x1:(x+b.x1*cw)/w,x2:(x+b.x2*cw)/w,y1:(y+b.y1*ch)/h,y2:(y+b.y2*ch)/h})
 }
 return [...base,...extra.values()].sort((a,b)=>b.score-a.score)
}
export function suggestMenu({confirmed,lots,dishes,settings,stock,liked,today,plan}){
 const names=new Set(confirmed.filter(x=>x.amount>0&&(!x.expiry||x.expiry>=today)).map(x=>x.name))
 const pool=dishes.filter(d=>d.items.some(n=>names.has(n))&&d.time<=settings.max_minutes&&!d.items.some(n=>settings.avoid.includes(n)))
 for(let days=Math.min(3,pool.length);days>0;days--){
   const options={...settings,days,max_repeats:1}
   try{
     const result=plan(options,pool,stock,liked,today,lots)
     if(result.meals.length===days)return {settings:options,result}
   }catch(error){if(!String(error.message).includes('Chưa ghép đủ món'))throw error}
 }
 return null
}
