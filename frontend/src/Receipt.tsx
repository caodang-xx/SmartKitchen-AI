import { useEffect, useState } from 'react'
import { Check, CookingPot } from 'lucide-react'
import { api, message, requestId } from './api'
import type { assess } from './planner'

type Props = {
  confirmation?: string
  dish: string
  plan: ReturnType<typeof assess>
  close: () => void
  refresh: () => Promise<void>
}
export default function Receipt({ dish, plan, close, refresh, confirmation }: Props) {
  const [id] = useState(() => confirmation ?? requestId())
  const [items] = useState(() =>
    plan.lines.map((i) => ({ name: i.name, amount: Math.ceil(i.need), unit: i.unit })),
  )
  const [error, warn] = useState('')
  const [status, set] = useState<'reading' | 'ready' | 'missing' | 'saving' | 'done'>('reading')
  const [missing, short] = useState<string[]>([])
  useEffect(() => {
    const cancel = new AbortController()
    api('cook/preview', 'POST', { dish, items }, cancel.signal)
      .then((result) => {
        short(
          result.missing.map((i: (typeof items)[number]) => i.name + ' ' + i.amount + ' ' + i.unit),
        )
        set(result.missing.length ? 'missing' : 'ready')
      })
      .catch((e) => {
        if (!cancel.signal.aborted) {
          warn(message(e))
          set('missing')
        }
      })
    return () => cancel.abort()
  }, [dish, items])
  async function submit() {
    set('saving')
    warn('')
    try {
      await api('cook', 'POST', { request_id: id, dish, items })
      set('done')
      await refresh()
    } catch (e) {
      warn(message(e))
      set('ready')
    }
  }
  return (
    <div className="cook-inner receipt">
      <CookingPot size={30} />
      <h3 id="dish-title">{status === 'done' ? 'Đã cập nhật tủ lạnh' : 'Xác nhận lượng đã nấu'}</h3>
      <b>{dish}</b>
      <ul className="portions">
        {items.map((i) => (
          <li key={i.name}>
            {i.name}
            <b>
              {i.amount} {i.unit}
            </b>
          </li>
        ))}
      </ul>
      {status === 'done' ? (
        <p role="status">Đã ghi lịch sử và trừ đúng lượng trên.</p>
      ) : (
        <>
          <small>Chỉ xác nhận khi đã dùng đúng lượng này. Hệ thống trừ lô gần hết hạn trước.</small>
          {!!missing.length && (
            <p role="alert">Tủ lạnh còn thiếu {missing.join(', ')}. Chưa trừ nguyên liệu.</p>
          )}
          {error && <p role="alert">{error}</p>}
          {status !== 'missing' && (
            <button className="action" disabled={status !== 'ready'} onClick={submit}>
              <Check size={17} />
              {status === 'reading'
                ? 'Đang kiểm tra kho…'
                : status === 'saving'
                  ? 'Đang lưu…'
                  : 'Xác nhận trừ kho'}
            </button>
          )}
        </>
      )}
      <button className="manual" onClick={close} disabled={status === 'saving'}>
        {status === 'done' ? 'Xong' : 'Đóng, không trừ kho'}
      </button>
    </div>
  )
}
