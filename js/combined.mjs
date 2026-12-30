// Sequential inference keeps only one WASM session active. Existing pantry edits win.
export async function combined({scan, existing, canonical, progress, signal}) {
 const names=new Set(existing.map(x=>canonical(x.name)))
 const queue=existing.length?[]:[['v5a','39 nguyên liệu']]
 for(const [id,label] of [['core20','Đậu cô ve'],['core13','Mướp đắng']])
   if(!names.has(canonical(label)))queue.push([id,label])
 const failures=[], fresh=new Map()
 let step=0, total=queue.length
 for(const [id,label] of queue){
   signal.throwIfAborted()
   const key=canonical(label)
   if(id!=='v5a' && fresh.get(key)?.top_confidence>=.25){total--;continue}
   const prefix='Bước '+(++step)+'/'+total+' · '+label
   progress(prefix)
   try{
     const result=await scan(id,AbortSignal.any([signal,AbortSignal.timeout(120000)]),msg=>progress(prefix+' · '+msg))
     signal.throwIfAborted()
     for(const item of result.suggestions){
       const name=canonical(item.name),score=item.top_confidence
       if(!name||names.has(name)||!Number.isFinite(score)||score>1||score<(id==='v5a'?.15:.25))continue
       if(id!=='v5a' && name!==key)continue
       if(!fresh.has(name)||score>fresh.get(name).top_confidence)fresh.set(name,{...item,specialist:id!=='v5a'||!!item.boxes?.[0]?.tile})
     }
   }catch{
     signal.throwIfAborted()
     failures.push(label)
   }
 }
 return {suggestions:[...fresh.values()],failures}
}
