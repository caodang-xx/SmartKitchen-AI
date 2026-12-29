export const guestKey='sk-guest-menu-v1'
export function memoryStore(today){
 const soon=new Date(Date.parse(today)+86400000).toISOString().slice(0,10)
 const lots=[['Trứng',3,'quả',soon],['Cà chua',200,'g',null],['Hành lá',20,'g',null],['Cà rốt',150,'g',null]].map(([name,amount,unit,expiry],i)=>({id:i+1,name,amount,unit,expiry}))
 const map=new Map([['sk-local-lots-v1',JSON.stringify(lots)],['sk-pantry',JSON.stringify(lots.map(x=>x.name))]])
 return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)}
}
export function readPlan(store,dishes){
 try{
  const obj=JSON.parse(store.getItem(guestKey))
  const {settings:s,result:r}=obj
  if(![1,3,7,2].includes(s.days)||!Number.isInteger(s.people)||s.people<1||s.people>20||!Array.isArray(s.avoid)||!Array.isArray(r.meals)||r.meals.length!==s.days||!Array.isArray(r.shopping)||!Array.isArray(r.expiring_unused)||!Array.isArray(r.ignored_lot_ids))return
  for(const meal of r.meals){
    const dish=dishes.find(d=>d.name===meal.dish)
    if(!dish||!Array.isArray(meal.items)||meal.items.length!==dish.items.length||!/^\d{4}-\d{2}-\d{2}$/.test(meal.date)||meal.items.some((x,i)=>x.name!==dish.items[i]||!Number.isFinite(x.amount)||!Number.isFinite(x.buy)||x.buy<0||x.amount<x.buy))return
  }
  return obj
 }catch{return}
}
export function secondsLeft(timer,now){
 return timer.until?Math.max(0,Math.ceil((timer.until-now)/1000)):timer.left??0
}
export function nextTimer(timer,action,now){
 const left=secondsLeft(timer,now)
 if(action==='reset')return {left:0,until:0,started:false}
 if(action==='pause')return {left,until:0,started:true}
 const next=Math.min(7200,left+(typeof action==='number'?action:0))
 return next?{left:next,until:now+next*1000,started:true}:timer
}
