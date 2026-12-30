import {smallImage,windowsFor,mergeTiles} from './scan-policy.mjs'
import {specs,assemble} from './core13.js'
import { boxes } from './boxes-core.js'
import { env, InferenceSession, Tensor } from '../ai/ort.wasm.min.mjs'
env.wasm.numThreads = 1
env.wasm.wasmPaths = new URL('../ai/', import.meta.url).href
export async function infer(data, progress, signal, version) {
  let stage = 'download',
    session
  try {
    const deep = version === 'deep'
    const expanded = version === 'v5a'||version==='multi'
    const read = async path => {
      const response = await fetch(new URL('../'+path,import.meta.url),{signal})
      if (!response.ok) throw Error(String(response.status))
      return new Uint8Array(await response.arrayBuffer())
    }
    const spec=specs[version]
    const bytes = spec ? await assemble(spec,read) : deep ? new Uint8Array(80364043) :
      await read(expanded ? './ai/ingredient-v5a.onnx' : './ai/ingredient-v3.onnx')
    if (deep) {
      const chunk = 16000000
      for(let i=0; i*chunk<bytes.length; i++) {
        const part = await read('./ai/deep-6807ab13-'+i+'.bin')
        if(part.length!==Math.min(chunk,bytes.length-i*chunk)) throw Error('Incomplete model')
        bytes.set(part,i*chunk)
      }
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
      if (Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('') !== '6807ab13b77359bcf988022a4dcc4f81a163dd95ba48126341724f8ca7ae47d7')
        throw Error('Invalid deep model')
    } else if (!spec && bytes.length !== (expanded ? 19250750 : 19243727)) throw Error('Incomplete model')
    stage = 'engine'
    session = await InferenceSession.create(bytes, {
      executionProviders: ['wasm'],
    })
    stage = 'image'
    progress()
    const bitmap = await createImageBitmap(data)
    const bw=bitmap.width,bh=bitmap.height,small=smallImage(bw,bh)
    async function pass([sx,sy,sw,sh]){
    signal?.throwIfAborted()
    const side = 640
    const canvas =
      typeof document === 'undefined'
        ? new OffscreenCanvas(side, side)
        : document.createElement('canvas')
    canvas.width = canvas.height = side
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'rgb(114,114,114)'
    ctx.fillRect(0, 0, side, side)
    const scale = side / Math.max(sw,sh)
    const w = Math.round(sw * scale),
      h = Math.round(sh * scale)
    ctx.drawImage(
      bitmap,sx,sy,sw,sh,
      Math.floor((side - w) / 2),
      Math.floor((side - h) / 2),
      w,
      h,
    )

    const rgba = ctx.getImageData(0, 0, side, side).data
    const plane = side * side
    const pixels = new Float32Array(plane * 3)
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < plane; i++)
        pixels[k * plane + i] = rgba[4 * i + k] / 255
    stage = 'run'
    const outputs = await session.run({
      [session.inputNames[0]]: new Tensor('float32', pixels, [
        1,
        3,
        side,
        side,
      ]),
    })
    const out = outputs[session.outputNames[0]]
    try {
      if(spec) return boxes(out.data,out.dims,spec[0],w,h,small?.40:.25,spec[1])
      return boxes(out.data,out.dims,deep ? 35 : expanded ? 39 : 30,w,h,small?.40:.15)
    } finally { Object.values(outputs).forEach(t=>t.dispose()) }
    }
    try{
      const base=await pass([0,0,bw,bh])
      if(version!=='multi')return base
      const tiles=[]
      for(const rect of windowsFor(bw,bh)){
        try{tiles.push({rect,hits:await pass(rect)})}
        catch{signal?.throwIfAborted();break}
      }
      return mergeTiles(base,tiles,bw,bh)
    }finally{bitmap.close()}
  } catch (e) {
    throw Error(stage, { cause: e })
  } finally {
    if (session) await session.release()
  }
}
