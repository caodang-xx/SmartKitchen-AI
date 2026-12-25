import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ChefHat, Check, Plus, Clock3, RotateCcw, ChevronRight, Search, Heart } from 'lucide-react'
import sample from './dishes.json'
import './style.css'
import Fridge from './Fridge'
import Cooking from './Cooking'

const aliases:Record<string,string> = {'Thịt lợn':'thịt heo','Đậu phụ':'đậu hũ','Hành lá':'hành hoa'}
const icons:Record<string,string> = {'Trứng':'🥚','Cà chua':'🍅','Hành lá':'🌱','Đậu phụ':'◻️','Tỏi':'🧄','Thịt lợn':'🥩','Cà rốt':'🥕','Bí đỏ':'🎃','Cơm':'🍚','Thịt gà':'🍗','Gừng':'🫚','Tôm':'🍤','Nấm':'🍄'}

function toss(button:HTMLButtonElement,item:string) {
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const bowl=document.querySelector<HTMLElement>('.hero img')!
  const a=button.getBoundingClientRect(), b=bowl.getBoundingClientRect()
  const x=a.left+a.width/2, y=a.top+a.height/2
  const dx=b.left+b.width/2-x, dy=b.top+b.height*0.64-y
  const token=document.createElement('span')
  token.textContent=icons[item] || '🥬'
  token.setAttribute('aria-hidden','true')
  Object.assign(token.style,{position:'fixed',pointerEvents:'none',left:x-16+'px',top:y-16+'px',fontSize:'30px',zIndex:'10'})
  document.body.append(token)
  const flight=token.animate([
    {transform:'scale(.6)'},
    {transform:'translate('+dx*.55+'px,'+(dy*.6-95)+'px) rotate(120deg) scale(1.3)',offset:.55},
    {transform:'translate('+dx+'px,'+dy+'px) rotate(300deg) scale(.25)',opacity:0}
  ],{duration:590,easing:'ease-in-out'})
  flight.onfinish=()=>{
    token.remove()
    bowl.animate([{transform:'scale(1)'},{transform:'scale(1.08,.92) rotate(-4deg)'},{transform:'scale(1)'}],320)
  }
}
const normalize = (s:string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d')

function useSaved(key:string, initial:string[]) {
  const [values,set] = useState<string[]>(() => {
    try {
      const data = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (Array.isArray(data)) return data.filter(x => typeof x === 'string')
    } catch { /* Storage may be unavailable in a private window. */ }
    return initial
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(values)) } catch { /* Keep in memory. */ }
  },[key,values])
  function toggle(item:string) {
    set(prev => prev.includes(item) ? prev.filter(x=>x!==item) : [...prev,item])
  }
  return {values,toggle,replace:set,clear:()=>set([])}
}

function Kitchen() {
  const [dishes,setDishes]=useState(sample)
  const [people,setPeople]=useState(2)
  const ingredients=[...new Set(dishes.flatMap(d=>d.items))]
  const [current,show] = useState<typeof sample[number] | null>(null)
  const [limit,setLimit]=useState(0)
  const pantry = useSaved('sk-pantry',[])
  const favorites = useSaved('sk-favorites',[])
  const [saved,setSaved] = useState(false)
  const [query,setQuery] = useState('')
  const [ready,setReady] = useState(false)
  const [status,setStatus] = useState('Đang kết nối')
  useEffect(()=>{
    const signal = AbortSignal.timeout(5000)
    if(location.protocol==='file:'){setStatus('Chế độ cục bộ');return}
    fetch('/api/recipes',{signal}).then(r=>r.json()).then(data=>{
      if(!Array.isArray(data)||!data.length) throw Error()
      setDishes(data)
      setStatus('Đã kết nối')
    }).catch(()=>setStatus('Chế độ cục bộ'))
  },[])
  const choices = ingredients.filter(i => normalize(i+" "+(aliases[i]||"")).includes(normalize(query.trim())))
  const results = dishes.map(d=>({...d,missing:d.items.filter(i=>!pantry.values.includes(i))}))
    .filter(d=>saved ? favorites.values.includes(d.name) : !pantry.values.length || d.missing.length<d.items.length)
    .filter(d=>!limit || d.time<=limit)
    .filter(d=>!ready || !d.missing.length)
    .sort((a,b)=>a.missing.length-b.missing.length || a.time-b.time)
  return <main className="max-w-6xl mx-auto px-5 md:px-10 pb-14">
        {current && <Cooking dish={current} people={people} close={()=>show(null)}/>}
    <header className="flex flex-wrap gap-2 items-center justify-between py-5">
      <b className="flex items-center gap-2 text-xl tracking-tight"><ChefHat size={30}/>SmartKitchen</b>
      <Fridge ingredients={ingredients} apply={values=>{pantry.replace(values);setReady(false);setSaved(false);setLimit(0);setQuery('')}}/>
      <button aria-pressed={saved} onClick={()=>{setSaved(!saved);setReady(false)}}><Heart size={17}/> Đã lưu ({favorites.values.length})</button>
    </header>
    <section className="hero flex items-center justify-between">
      <div><b className="uppercase tracking-[.2em] text-xs">Bếp nhà · {dishes.length} món Việt</b>
      <h1>Hôm nay ăn gì?</h1>
      <p>Chọn nguyên liệu đang có để tìm món và xem cần mua thêm gì.</p></div>
      <img src="/bowl.svg" alt=""/>
    </section>
    <div className="grid md:grid-cols-[310px_1fr] gap-7 mt-8 items-start">
      <aside>
        <div className="flex justify-between items-center"><h2>Trong bếp ({pantry.values.length})</h2>
        <button className="icon" aria-label="Bỏ chọn hết" title="Bỏ chọn hết" onClick={()=>{pantry.clear();setReady(false);setLimit(0);setQuery('')}}><RotateCcw size={18}/></button></div>
        <div className="flex items-center justify-between mt-4"><b>Khẩu phần</b>
        <div className="flex gap-3 items-center"><button aria-label="Giảm khẩu phần" disabled={people===1} onClick={()=>setPeople(people-1)}>−</button>
        <span aria-live="polite">{people} người</span>
        <button aria-label="Tăng khẩu phần" disabled={people===12} onClick={()=>setPeople(people+1)}>+</button></div></div>
        <label className="search flex gap-2 items-center"><Search size={18}/><input type="search" value={query} aria-label="Tìm nguyên liệu" placeholder="Tìm nguyên liệu…" onChange={e=>setQuery(e.target.value)}/></label>
        <div className="flex flex-wrap gap-2">{choices.map(item=>{
          const active=pantry.values.includes(item)
          return <button key={item} aria-pressed={active} onClick={e=>{if(!active)toss(e.currentTarget,item);pantry.toggle(item)}}>{active?<Check size={16}/>:<Plus size={16}/>}{item}</button>
        })}{!choices.length && <p>Không tìm thấy nguyên liệu.</p>}</div>
        <small>Giả sử có sẵn dầu ăn, nước mắm, muối và đường. Bộ lọc chỉ xét loại nguyên liệu. Mở cách nấu để xem lượng cần dùng.</small>
      </aside>
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 aria-live="polite">{saved?'Món đã lưu':pantry.values.length?'Gợi ý cho bạn':'Khám phá món'} ({results.length})</h2>
          <select aria-label="Thời gian nấu" value={limit} onChange={e=>setLimit(Number(e.target.value))}>
            <option value={0}>Mọi thời lượng</option>
            {[10,15,20,30].map(t=><option key={t} value={t}>Tối đa {t} phút</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ready} onChange={()=>setReady(!ready)}/>Chỉ món đủ nguyên liệu</label>
        </div>
        {!results.length && <article>{ready||limit?'Bỏ lọc hoặc chọn thêm nguyên liệu để xem món.': 'Nhấn trái tim trên món yêu thích để lưu ở đây.'}</article>}
        {results.map(d=>{
          const liked=favorites.values.includes(d.name)
          return <article key={d.name}>
            <div className="flex items-center justify-between">
              <span key={d.missing.length} className={d.missing.length?'missing':'ready'}>{d.missing.length?'Thiếu '+d.missing.length+' loại':'Đủ nguyên liệu'}</span>
              <button className="icon" aria-label={'Lưu '+d.name} aria-pressed={liked} onClick={()=>favorites.toggle(d.name)}><Heart size={19} fill={liked?'currentColor':'none'}/></button>
            </div>
            <h3>{d.name}</h3>
            <p>{d.missing.length?'Mua thêm · '+d.missing.join(', '):d.items.join(' · ')}</p>
            <button className="open-dish" onClick={()=>show(d)} aria-label={'Cách nấu '+d.name}>
              Cách nấu <ChevronRight size={16}/><span className="ml-auto flex items-center gap-1"><Clock3 size={15}/>{d.time} phút</span>
            </button>
          </article>
        })}
      </section>
    </div>
    <footer className="mt-8 text-sm">SmartKitchen · {status}</footer>
  </main>
}
createRoot(document.getElementById('root')!).render(<Kitchen/>)
