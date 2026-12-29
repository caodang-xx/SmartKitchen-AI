import { boxes } from './boxes51.js'
import { env, InferenceSession, Tensor } from './ai/ort.wasm.min.mjs'
env.wasm.numThreads = 1
env.wasm.wasmPaths = new URL('./ai/', self.location.href).href
export async function infer(data, progress, signal, version) {
  let stage = 'download',
    session
  try {
    const deep = version === 'deep'
    const expanded = version === 'v5a'
    const read = async path => {
      const response = await fetch(path,{signal})
      if (!response.ok) throw Error(String(response.status))
      return new Uint8Array(await response.arrayBuffer())
    }
    const bytes = deep ? new Uint8Array(80364043) :
      await read(expanded ? '/ai/ingredient-v5a.onnx' : '/ai/ingredient-v3.onnx')
    if (deep) {
      const chunk = 16000000
      for(let i=0; i*chunk<bytes.length; i++) {
        const part = await read('/ai/deep-6807ab13-'+i+'.bin')
        if(part.length!==Math.min(chunk,bytes.length-i*chunk)) throw Error('Incomplete model')
        bytes.set(part,i*chunk)
      }
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
      if (Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('') !== '6807ab13b77359bcf988022a4dcc4f81a163dd95ba48126341724f8ca7ae47d7')
        throw Error('Invalid deep model')
    } else if (bytes.length !== (expanded ? 19250750 : 19243727)) throw Error('Incomplete model')
    stage = 'engine'
    session = await InferenceSession.create(bytes, {
      executionProviders: ['wasm'],
    })
    stage = 'image'
    progress()
    const bitmap = await createImageBitmap(data)
    const side = 640
    const canvas =
      typeof document === 'undefined'
        ? new OffscreenCanvas(side, side)
        : document.createElement('canvas')
    canvas.width = canvas.height = side
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'rgb(114,114,114)'
    ctx.fillRect(0, 0, side, side)
    const scale = side / Math.max(bitmap.width, bitmap.height)
    const w = Math.round(bitmap.width * scale),
      h = Math.round(bitmap.height * scale)
    ctx.drawImage(
      bitmap,
      Math.floor((side - w) / 2),
      Math.floor((side - h) / 2),
      w,
      h,
    )
    bitmap.close()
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
      return boxes(out.data,out.dims,deep ? 35 : expanded ? 39 : 30,w,h,.15)
    } finally { Object.values(outputs).forEach(t=>t.dispose()) }
  } catch (e) {
    throw Error(stage, { cause: e })
  } finally {
    if (session) await session.release()
  }
}
