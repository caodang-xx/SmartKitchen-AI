import fs from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const root=process.cwd()+'/dist'
globalThis.self={location:{href:pathToFileURL(root+'/worker-core.js').href}}
globalThis.fetch=async url=>new Response(await fs.readFile(root+url))
globalThis.createImageBitmap=async data=>({width:640,height:640,data,close(){}})
globalThis.OffscreenCanvas=class{getContext(){return this}fillRect(){}drawImage(b){this.data=b.data}getImageData(){return this}}
const {infer}=await import(root+'/scan-multi.js')
const {env}=await import(root+'/ai/ort.wasm.min.mjs')
env.wasm.wasmBinary=await fs.readFile(root+'/ai/ort-wasm-simd-threaded.wasm')
const {combined}=await import(root+'/combined-v2.mjs')
const labels=Array.from({length:39},(_,i)=>i===34?'Mướp đắng':i===18?'Đậu cô ve':'class-'+i)
const pixels=process.argv[2]?await fs.readFile(process.argv[2]):Buffer.alloc(640*640*4,128)
if(pixels.length!==640*640*4)throw Error("Expected a 640x640 RGBA frame")
const result=await combined({signal:new AbortController().signal,progress:console.log,canonical:x=>x,existing:[],scan:async(tag,signal)=>{
 const hits=await infer(pixels,()=>{},signal,tag)
 return {suggestions:hits.map(h=>({name:tag==='v5a'?labels[h.id]:tag==='core13'?'Mướp đắng':'Đậu cô ve',top_confidence:h.score}))}
}})
console.log(result)
if(result.failures.length || (!process.argv[2] && result.suggestions.length)) throw Error("Check inference")
