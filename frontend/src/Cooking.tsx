import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CookingPot, X } from 'lucide-react'
import type dishes from './dishes.json'

type Dish = typeof dishes[number]
type Props = {dish:Dish, people:number, close:()=>void}

export default function Cooking({dish,people,close}:Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [step,setStep] = useState(-1)
  const steps = dish.steps.split(/(?<=[.!?])\s+/).filter(Boolean)
  const done = step===steps.length
  useEffect(()=>{
    const modal = dialog.current!
    modal.showModal()
    const previous=document.body.style.overflow
    document.body.style.overflow='hidden'
    return ()=>{modal.close();document.body.style.overflow=previous}
  },[])
  return <dialog ref={dialog} aria-labelledby="dish-title" onCancel={close}
    onClick={event=>{if(event.target===dialog.current)close()}}>
    <div className="cook-inner">
      <div className="flex items-center justify-between">
        <b className="text-sm">{dish.time} phút · {people} người</b>
        <button aria-label="Đóng công thức" onClick={close}><X size={18}/></button>
      </div>
      <h3 id="dish-title">{dish.name}</h3>
      {step<0 ? <>
        <ul className="portions">{dish.items.map((item,i)=>{
          const amount=dish.amounts[i]*people/dish.servings
          return <li key={item}>{item}<b>{item==='Trứng'?Math.ceil(amount)+' quả':amount.toLocaleString('vi-VN')+' g'}</b></li>
        })}</ul>
        <ol className="my-5 list-decimal pl-5 space-y-2">{steps.map((s,i)=><li key={i}>{s}</li>)}</ol>
        <button className="action" onClick={()=>setStep(0)}><CookingPot size={20}/> Bắt đầu nấu</button>
      </> : <>
        <div className="track"><div style={{width:100*step/steps.length+'%'}}/></div>
        <div aria-live="polite" className="instruction" key={step}>
          {done?<><Check size={48}/><h3>Chúc bạn ngon miệng!</h3></>:<>
            <div className="pot"><i/><i/><i/><CookingPot size={52}/></div>
            <b>Bước {step+1} / {steps.length}</b><p>{steps[step]}</p>
          </>}
        </div>
        <div className="flex gap-2">
          <button aria-label="Quay lại bước trước" onClick={()=>setStep(step-1)}><ArrowLeft size={18}/></button>
          <button className="action" onClick={()=>done?close():setStep(step+1)}>
            {done?'Về danh sách':step===steps.length-1?'Hoàn thành':'Bước tiếp theo'} <ArrowRight size={18}/>
          </button>
        </div>
      </>}
    </div>
  </dialog>
}
