import { instructions } from './cooking/compiler'
import { useEffect, useRef, useState } from 'react'
import { Check, CookingPot, X } from 'lucide-react'
import Guide from './cooking/Guide'
import { photo, portion, type Dish } from './catalog'

type Props = {
  dish: Dish
  people: number
  close: () => void
  setPeople: (n: number) => void
  missing: string[]
  add: (items: string[]) => void
}

export default function Cooking({ dish, people, close, setPeople, missing, add }: Props) {
  const [added, mark] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState(-1)
  const steps = instructions(dish.steps)
  function move(index: number) {
    setStep(index)
    dialog.current?.scrollTo(0, 0)
    if (step < 0 || index < 0) dialog.current?.focus({ preventScroll: true })
  }
  useEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      modal.close()
      document.body.style.overflow = previous
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      className={step >= 0 ? 'guided' : ''}
      aria-labelledby="dish-title"
      onCancel={close}
      onClick={(event) => {
        if (event.target === dialog.current) close()
      }}
    >
      {step >= 0 ? (
        <Guide index={step} move={move} people={people} steps={steps} close={close} dish={dish} />
      ) : (
        <>
          {photo(dish.name) && <img className="dish-cover" src={photo(dish.name)} alt="" />}
          <div className="cook-inner">
            <div className="flex items-center justify-between">
              <b className="text-sm">
                {dish.time} phút · {people} người
              </b>
              <button aria-label="Đóng công thức" onClick={close}>
                <X size={18} />
              </button>
            </div>
            <h3 id="dish-title">{dish.name}</h3>

            <div className="row">
              <b>Nguyên liệu</b>
              <select
                value={people}
                aria-label="Khẩu phần"
                onChange={(e) => setPeople(Number(e.target.value))}
              >
                {Array.from({ length: 12 }, (_, n) => (
                  <option key={n} value={n + 1}>
                    {n + 1} người
                  </option>
                ))}
              </select>
            </div>
            <ul className="portions">
              {dish.items.map((item, i) => (
                <li key={item}>
                  <span>
                    {item}
                    {!missing.includes(item) && <Check size={15} />}
                  </span>
                  <b>{portion(dish, i, people)}</b>
                </li>
              ))}
            </ul>
            <small>
              Dầu ăn, muối, đường và nước mắm tùy khẩu vị. Kiểm tra lượng thực tế trước khi nấu.
            </small>
            {!!missing.length && (
              <button
                className="add"
                onClick={() => {
                  add(missing)
                  mark(true)
                }}
                disabled={added}
              >
                {added
                  ? 'Đã thêm vào danh sách đi chợ'
                  : '+ Thêm ' + missing.length + ' nguyên liệu thiếu vào danh sách đi chợ'}
              </button>
            )}
            <ol className="my-5 list-decimal pl-5 space-y-2">
              {steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            <button className="action" onClick={() => move(0)}>
              <CookingPot size={20} /> Bắt đầu nấu
            </button>
          </div>
        </>
      )}
    </dialog>
  )
}
