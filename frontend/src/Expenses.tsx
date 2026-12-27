import { useSaved } from './useSaved'
import { todayVN } from './api'

const money = (value:number) => value.toLocaleString('vi-VN') + ' đ'

export function Expenses({account}:{account:string}) {
  const log = useSaved('sk-expenses', [], account)
  const today = todayVN()
  const start = new Date(Date.parse(today) - 6 * 86400000).toISOString().slice(0,10)
  const entries = log.values.map(raw => {
    const [day,amount] = raw.split('|')
    return {raw,day,amount:Number(amount)}
  }).filter(e=>Number.isSafeInteger(e.amount) && e.amount>0 && e.day<=today)
  const total = entries.reduce((n,e)=>n+(e.day>=start?e.amount:0),0)
  return <details className="expenses">
    <summary>Đã chi 7 ngày qua · {money(total)}</summary>
    <p>{account?'Lưu trong phiên này':'Lưu trên trình duyệt này'} · Nhập tiền thực trả hôm nay.</p>
    <form onSubmit={e=>{
      e.preventDefault()
      const amount = Number(new FormData(e.currentTarget).get('amount'))
      if(!Number.isSafeInteger(amount) || amount<=0 || amount>100000000) return
      log.replace([todayVN()+'|'+amount+'|'+Date.now(),...log.values])
      e.currentTarget.reset()
    }}>
      <input type="number" inputMode="numeric" name="amount" min="1" max="100000000" step="1" required placeholder="Số tiền (đ)" aria-label="Số tiền thực trả"/>
      <button type="submit">Ghi chi</button>
    </form>
    {entries.map(e=><div key={e.raw} className="row">
      <span>{e.day.split('-').reverse().join('/')} · {money(e.amount)}</span>
      <button onClick={()=>log.toggle(e.raw)} aria-label={'Xóa khoản '+money(e.amount)}>Xóa</button>
    </div>)}
  </details>
}
