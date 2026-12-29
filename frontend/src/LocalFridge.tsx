import { StockBackup } from './StockBackup'
import { useState } from 'react'
import { todayVN, type Lot } from './api'
import { unit } from './planner'

const key = 'sk-local-lots-v1'
export function readLots(): Lot[] {
  const data = JSON.parse(localStorage.getItem(key) ?? '[]')
  if (!Array.isArray(data) || !data.every(l => l && Number.isSafeInteger(l.id) &&
    typeof l.name === 'string' && l.unit === unit(l.name) && Number.isSafeInteger(l.amount) &&
    l.amount > 0 && (l.expiry === null || /^\d{4}-\d\d-\d\d$/.test(l.expiry)))) throw Error()
  return data
}
export function useLocalLots(enabled:boolean) {
  const [state, set] = useState(()=>{
    try { return {lots:enabled ? readLots() : [], warning:''} }
    catch { return {lots:[] as Lot[], warning:'Không đọc được tủ lạnh. Kiểm tra quyền lưu dữ liệu của trình duyệt.'} }
  })
  function save(lots:Lot[]) {
    try {
      const current = readLots()
      if (JSON.stringify(current)!==JSON.stringify(state.lots)) {
        set({lots:current,warning:'Tủ đã thay đổi ở thẻ khác. Kiểm tra lại trước khi lưu.'})
        return false
      }
      localStorage.setItem(key, JSON.stringify(lots))
      set({lots,warning:''})
      return true
    } catch {
      set({...state,warning:'Không lưu được. Kiểm tra dung lượng và quyền lưu dữ liệu.'})
      return false
    }
  }
  return {...state,save}
}

export function LocalFridge({ingredients,lots,warning,save,apply,scan}:{
  ingredients:string[]
  lots:Lot[]
  warning:string
  save:(next:Lot[])=>boolean
  apply:()=>void
  scan:()=>void
}) {
  const [draft,edit] = useState<Lot>()
  const [remove,confirm] = useState<number>()
  const today=todayVN()
  const soon=new Date(Date.parse(today)+2*86400000).toISOString().slice(0,10)
  const sorted=[...lots].sort((a,b)=>(a.expiry??'9999').localeCompare(b.expiry??'9999'))
  return <div className="local-fridge">
    <p>Chỉ lưu trên trình duyệt này. Thêm riêng từng lần mua để theo dõi hạn dùng.</p>
    {warning && <p role="alert">{warning}</p>}
    <StockBackup lots={lots} ingredients={ingredients} save={next=>{if(!save(next)) return false; edit(undefined);confirm(undefined);return true}}/>
    <form key={draft?.id??'new'} onSubmit={e=>{
      e.preventDefault()
      const data=new FormData(e.currentTarget)
      const name=String(data.get('name'))
      const lot={id:draft?.id??Math.max(Date.now(),...lots.map(l=>l.id!+1)),name,amount:Number(data.get('amount')),unit:unit(name),expiry:String(data.get('expiry'))||null}
      if(save(draft?.id?lots.map(l=>l.id===draft.id?lot:l):[...lots,lot])){
        e.currentTarget.reset()
        edit(undefined)
      }
    }}>
      <label>Nguyên liệu<select name="name" value={draft?.name??ingredients[0]} onChange={e=>{
        const name=e.target.value
        edit({...draft,name,unit:unit(name),amount:draft?.amount??0,expiry:draft?.expiry??null})
      }}>{ingredients.map(n=><option key={n}>{n}</option>)}</select></label>
      <label>Số lượng ({unit(draft?.name??ingredients[0])})<input name="amount" type="number" inputMode="numeric" required min="1" max="1000000" defaultValue={draft?.amount||''}/></label>
      <label>Hạn dùng (nếu có)<input type="date" name="expiry" defaultValue={draft?.expiry??''}/></label>
      <button className="action">{draft?.id?'Lưu thay đổi':'Thêm vào tủ'}</button>
      {draft?.id?<button type="button" onClick={()=>edit(undefined)}>Hủy sửa</button>:<button type="button" onClick={scan}>Quét nguyên liệu</button>}
    </form>
    <h3>Trong tủ · {lots.length} lô</h3>
    {sorted.map(l=><div key={l.id} className="local-lot">
      <div><strong>{l.name} · {l.amount} {l.unit}</strong>
        <small className={l.expiry && l.expiry<=soon?'due':''}>{!l.expiry?'Chưa đặt hạn':
          (l.expiry<today?'Quá hạn · bỏ qua':l.expiry===today?'Hết hạn hôm nay':l.expiry<=soon?'Sắp hết hạn':'Hạn dùng')+' · '+l.expiry.split('-').reverse().join('/')}</small></div>
      {remove===l.id?<><button onClick={()=>confirm(undefined)}>Hủy</button>
        <button onClick={()=>{if(save(lots.filter(x=>x.id!==l.id))){confirm(undefined);edit(undefined)}}}>Xác nhận xóa</button></>:
        <><button onClick={e=>{edit(l);confirm(undefined);e.currentTarget.closest('.local-fridge')?.querySelector('form')?.scrollIntoView()}}>Sửa</button>
        <button onClick={()=>confirm(l.id)}>Xóa</button></>}
    </div>)}
    <button className="action mt-5" onClick={apply}>Tìm món từ tủ lạnh</button>
  </div>
}
