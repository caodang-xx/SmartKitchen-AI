import { infer } from './inference-v3.js'
self.onmessage = async ({ data }) => {
  try {
    const scores = await infer(data, () => self.postMessage({ ready: true }))
    self.postMessage({ scores })
  } catch (e) {
    self.postMessage({ error: e.message })
  }
}
