import { names_by_id } from '../../ai/v3-validation.json'
export const localAI = import.meta.env.VITE_BROWSER_AI === '1'

function background(blob: Blob, signal: AbortSignal, ready: () => void) {
  return new Promise<number[]>((resolve, reject) => {
    const worker = new Worker('/detect-worker.js?v=3.1', { type: 'module' })
    const stop = () => {
      worker.terminate()
      signal.removeEventListener('abort', fail)
    }
    function fail() {
      stop()
      reject(Error('worker'))
    }
    signal.addEventListener('abort', fail, { once: true })
    worker.onerror = fail
    worker.onmessage = ({ data }) => {
      if (data.ready) return ready()
      stop()
      if (data.scores) resolve(data.scores)
      else reject(Error(data.error))
    }
    worker.postMessage(blob)
  })
}
export async function detectLocal(
  blob: Blob,
  signal: AbortSignal,
  progress: (text: string) => void,
) {
  const ready = () => progress('Đang nhận diện trên thiết bị…')
  progress('Đang mở AI trên thiết bị…')
  let scores: number[]
  try {
    scores = await background(blob, signal, ready)
  } catch {
    if (signal.aborted)
      throw Error('Hết thời gian tải AI. Hãy thử lại khi mạng ổn định.')
    progress('Đang thử chế độ tương thích…')
    try {
      const path = '/inference-v3.js'
      const { infer } = await import(/* @vite-ignore */ path)
      scores = await infer(blob, ready, signal)
    } catch (e) {
      const errors: Record<string, string> = {
        download:
          'Chưa tải đủ mô hình 19 MB. Kiểm tra kết nối rồi bấm Nhận diện lại.',
        engine:
          'Không mở được WebAssembly. Thử trình duyệt Chrome hoặc Edge mới nhất và đóng bớt thẻ.',
        image: 'Không đọc được ảnh. Hãy thử ảnh JPG khác.',
        run: 'Thiết bị không xử lý xong ảnh. Thử đóng bớt thẻ hoặc nhập tay.',
      }
      throw Error(
        errors[e instanceof Error ? e.message : ''] ??
          'Không tải được bộ nhận diện. Hãy mở lại trang bằng trình duyệt ngoài hoặc nhập tay.',
      )
    }
  }
  return {
    suggestions: names_by_id
      .map((name, i) => ({
        name,
        top_confidence: Number(scores[i]),
        unit_hint: name === 'Trứng' ? 'quả' : 'g',
      }))
      .filter((s) => s.top_confidence >= 0.25)
      .sort((a, b) => b.top_confidence - a.top_confidence),
  }
}
