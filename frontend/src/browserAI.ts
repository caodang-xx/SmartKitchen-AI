import {deepNames} from './deepScan'
import expanded from '../../ai/v5-names.json'
export type Version = 'v3' | 'v5a' | 'deep'
export type Hit = {id:number;score:number;x1:number;y1:number;x2:number;y2:number}
export const classNames = (version:Version) => version==='deep' ? Array.from({length:35},(_,i)=>deepNames[i] || '') : version==='v5a' ? expanded : names_by_id
import { names_by_id } from '../../ai/v3-validation.json'
export const localAI = import.meta.env.VITE_BROWSER_AI === '1'

function background(version:Version, blob: Blob, signal: AbortSignal, ready: () => void) {
  return new Promise<Hit[]>((resolve, reject) => {
    const worker = new Worker('/scan-worker51.js', { type: 'module' })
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
      if (data.hits) resolve(data.hits)
      else reject(Error(data.error))
    }
    worker.postMessage({blob,version})
  })
}
export async function detectLocal(
  version:Version,
  blob: Blob,
  signal: AbortSignal,
  progress: (text: string) => void,
) {
  const ready = () => progress('Đang nhận diện trên thiết bị…')
  progress('Đang mở AI trên thiết bị…')
  let hits: Hit[]
  try {
    hits = await background(version,blob, signal, ready)
  } catch {
    if (signal.aborted)
      throw Error('Hết thời gian tải AI. Hãy thử lại khi mạng ổn định.')
    progress('Đang thử chế độ tương thích…')
    try {
      const path = '/scan51.js'
      const { infer } = await import(/* @vite-ignore */ path)
      hits = await infer(blob, ready, signal, version)
    } catch (e) {
      const errors: Record<string, string> = {
        download: version==='deep' ? 'Không tải được bộ quét chuyên sâu. Bạn vẫn có thể dùng quét thường.' : 'Chưa tải đủ mô hình 19 MB. Kiểm tra kết nối rồi bấm Nhận diện lại.',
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
  const names=classNames(version)
  return {
    suggestions: [...new Set(hits.filter(h=>names[h.id]).map(h=>h.id))].map(id=>{
      const boxes=hits.filter(h=>h.id===id)
      return {name:names[id],top_confidence:boxes[0].score,boxes,
        unit_hint:names[id]==='Trứng'?'quả':'g'}
    })
  }
}
