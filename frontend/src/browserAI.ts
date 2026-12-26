import { names_by_id } from '../../ai/v3-validation.json'
export const localAI = import.meta.env.VITE_BROWSER_AI === '1'
export function detectLocal(blob: Blob, signal: AbortSignal, progress: (text: string) => void) {
  return new Promise<{
    suggestions: { name: string; top_confidence: number; unit_hint: string }[]
  }>((resolve, reject) => {
    const worker = new Worker('/detect-worker.js', { type: 'module' })
    const stop = () => {
      worker.terminate()
      signal.removeEventListener('abort', fail)
    }
    function fail() {
      stop()
      reject(Error('Không chạy được AI trên thiết bị. Kiểm tra mạng hoặc nhập tay.'))
    }
    signal.addEventListener('abort', fail, { once: true })
    worker.onerror = fail
    worker.onmessage = ({ data }) => {
      if (data.ready) {
        progress('Đang nhận diện trên thiết bị…')
        return
      }
      if (!data.scores) {
        fail()
        return
      }
      stop()
      resolve({
        suggestions: names_by_id
          .map((name, i) => ({
            name,
            top_confidence: Number(data.scores[i]),
            unit_hint: name === 'Trứng' ? 'quả' : 'g',
          }))
          .filter((s) => s.top_confidence >= 0.25)
          .sort((a, b) => b.top_confidence - a.top_confidence),
      })
    }
    progress('Đang mở AI trên thiết bị…')
    worker.postMessage(blob)
  })
}
