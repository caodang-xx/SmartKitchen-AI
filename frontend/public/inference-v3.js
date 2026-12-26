import { env, InferenceSession, Tensor } from './ai/ort.wasm.min.mjs'
env.wasm.numThreads = 1
env.wasm.wasmPaths = new URL('./ai/', self.location.href).href
export async function infer(data, progress, signal) {
  let stage = 'download',
    session
  try {
    const res = await fetch('/ai/ingredient-v3.onnx', { signal })
    if (!res.ok) throw Error(String(res.status))
    const bytes = new Uint8Array(await res.arrayBuffer())
    if (bytes.length !== 19243727) throw Error('Incomplete model')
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
    const [, channels, n] = out.dims
    if (channels !== 34 || n !== 8400) throw Error('Unexpected model output')
    // One suggestion per class. Keep just the best anchor, never estimate quantities.
    const scores = Array(30).fill(0)
    for (let i = 0; i < n; i++) {
      let id = 0,
        score = 0
      for (let k = 0; k < 30; k++) {
        const value = out.data[(4 + k) * n + i]
        if (value > score) {
          id = k
          score = value
        }
      }
      if (score >= 0.25) scores[id] = Math.max(score, scores[id])
    }
    out.dispose()

    return scores
  } catch (e) {
    throw Error(stage, { cause: e })
  } finally {
    if (session) await session.release()
  }
}
