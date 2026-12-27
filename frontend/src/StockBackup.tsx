import { useState } from 'react'
import { todayVN, type Lot } from './api'
import { restoreLots } from './localInventory'
import type { LocalStock } from './LocalReceipt'

export function StockBackup({lots, save, ingredients}:LocalStock & {ingredients:string[]}) {
  const [pending, preview] = useState<{before:Lot[], after:Lot[]}>()
  const [message, tell] = useState('')
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({format:'SmartKitchen-fridge-1',lots})],{type:'application/json'}))
    const link = document.createElement('a')
    link.href = url
    link.download = 'SmartKitchen-tu-lanh-'+todayVN()+'.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url),30000)
  }
  return <details className="expenses">
    <summary>Sao lưu và khôi phục tủ lạnh</summary>
    <p>Tệp chỉ chứa nguyên liệu, số lượng và hạn dùng. Bạn có thể chuyển tệp sang máy khác.</p>
    <button type="button" className="manual" disabled={!lots.length} onClick={download}>Tải bản sao tủ lạnh</button>
    <label>Chọn bản sao để khôi phục
      <input type="file" accept=".json,application/json" onChange={async e => {
        const file = e.target.files?.[0]
        e.target.value = ''
        preview(undefined)
        tell('')
        if (!file) return
        try {
          if (file.size > 1000000) throw Error()
          preview({before:lots,after:restoreLots(await file.text(),ingredients)})
        } catch { tell('Tệp không hợp lệ. Tủ lạnh vẫn giữ nguyên.') }
      }}/>
    </label>
    {pending && <div>
      <p>Thay toàn bộ {lots.length} lô hiện tại bằng {pending.after.length} lô trong tệp?</p>
      <ul>{pending.after.slice(0,5).map(l=><li key={l.id}>{l.name} · {l.amount} {l.unit}</li>)}</ul>
      <button type="button" className="action" onClick={()=>{
        tell(pending.before === lots && save(pending.after) ? 'Đã khôi phục tủ lạnh.' : 'Không thể khôi phục. Kiểm tra lại tủ lạnh.')
        preview(undefined)
      }}>Xác nhận thay thế</button>
      <button type="button" className="manual" onClick={()=>preview(undefined)}>Hủy</button>
    </div>}
    <p role="status">{message}</p>
  </details>
}
