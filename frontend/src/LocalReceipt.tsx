import { useState } from 'react'
import { todayVN, type Lot } from './api'
import { consume } from './localInventory'
import type { assess } from './planner'

export type LocalStock = { lots: Lot[]; save: (lots: Lot[]) => boolean }

export default function LocalReceipt({ stock, dish, plan, close }: {
  stock: LocalStock; dish: string; plan: ReturnType<typeof assess>; close: () => void
}) {
  const [done, setDone] = useState(false)
  const [error, warn] = useState('')
  const items = plan.lines.map(i => ({name:i.name, amount:Math.ceil(i.need), unit:i.unit}))
  const { missing } = consume(stock.lots, items, todayVN())
  function confirm() {
    const check = consume(stock.lots, items, todayVN())
    if (check.missing.length || !stock.save(check.next)) {
      warn('Chưa trừ kho. Kiểm tra lại tủ lạnh và quyền lưu trên thiết bị.')
      return
    }
    setDone(true)
  }
  return <div className="cook-inner receipt">
    <h3 id="dish-title">{done ? 'Đã cập nhật tủ lạnh' : 'Xác nhận lượng đã nấu'}</h3>
    <b>{dish}</b>
    <ul className="portions">{items.map(i => <li key={i.name}>{i.name}<b>{i.amount} {i.unit}</b></li>)}</ul>
    {done ? <p role="status">Đã trừ lượng trên khỏi tủ lạnh trên thiết bị này.</p> : <>
      <small>Chỉ xác nhận khi đã dùng đúng lượng này. Ưu tiên lô gần hết hạn, bỏ qua lô quá hạn.</small>
      {error ? <p role="alert">{error}</p> : missing.length ?
        <p role="alert">Tủ lạnh thiếu {missing.join(', ')}. Chưa trừ nguyên liệu. Hãy nhập phần đã mua vào tủ.</p> :
        <button className="action" onClick={confirm}>Xác nhận trừ kho</button>}
    </>}
    <button className="manual" onClick={close}>{done ? 'Xong' : 'Đóng, không trừ kho'}</button>
  </div>
}
