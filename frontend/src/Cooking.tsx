import LocalReceipt, { type LocalStock } from './LocalReceipt'
import { DishArt } from './DishArt'
import { gapLabel, money, type assess } from './planner'
import { instructions } from './cooking/compiler'
import { useEffect, useRef, useState } from 'react'
import { Check, CookingPot, X } from 'lucide-react'
import type { Meal } from './menuLogic'
import Receipt from './Receipt'
import Guide from './cooking/Guide'
import { photo, type Dish } from './catalog'

type Props = {
  localStock?: LocalStock
  account: string
  planned?: Meal
  refresh: () => Promise<void>
  dish: Dish
  people: number
  close: () => void
  setPeople: (n: number) => void
  plan: ReturnType<typeof assess>
  add: (items: string[]) => void
}

export default function Cooking({
  dish,
  people,
  close,
  setPeople,
  plan,
  add,
  localStock,
  account,
  planned,
  refresh,
}: Props) {
  const [receipt, confirm] = useState(false)
  const [addedFor, mark] = useState(0)
  const added = addedFor === people
  const { missing } = plan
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
      className={step >= 0 && !receipt ? 'guided' : ''}
      aria-labelledby="dish-title"
      onCancel={close}
      onClick={(event) => {
        if (event.target === dialog.current) close()
      }}
    >
      {receipt && localStock ? <LocalReceipt stock={localStock} dish={dish.name} plan={plan} close={close}/> : receipt ? (
        <Receipt
          confirmation={planned?.confirmation}
          dish={dish.name}
          plan={plan}
          close={close}
          refresh={refresh}
        />
      ) : step >= 0 ? (
        <Guide
          finish={(account || localStock) && !planned?.cooked ? () => { confirm(true); dialog.current?.scrollTo(0,0) } : undefined}
          index={step}
          move={move}
          people={people}
          steps={steps}
          close={close}
          dish={dish}
        />
      ) : (
        <>
          {photo(dish.name) ? <img className="dish-cover" src={photo(dish.name)} alt="" /> : <DishArt dish={dish} cover/>}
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
                disabled={!!planned}
                value={people}
                aria-label="Khẩu phần"
                onChange={(e) => setPeople(Number(e.target.value))}
              >
                {Array.from({ length: 20 }, (_, n) => (
                  <option key={n} value={n + 1}>
                    {n + 1} người
                  </option>
                ))}
              </select>
            </div>
            {planned && (
              <small>
                Lượng đã phân bổ cho bữa này. Chỉnh số người trong Thực đơn để tính lại cả lịch.
              </small>
            )}
            <ul className="portions">
              {plan.lines.map((line) => (
                <li key={line.name}>
                  <span>
                    {line.name}
                    {line.gap === 0 && <Check size={15} />}
                  </span>
                  <div className="need">
                    <b>
                      {line.need.toLocaleString('vi-VN')} {line.unit}
                    </b>
                    {line.gap === null ? (
                      <small>Kiểm tra đơn vị</small>
                    ) : line.gap > 0 ? (
                      <small>
                        Mua {line.gap.toLocaleString('vi-VN')} {line.unit} ·{' '}
                        {line.cost === null ? 'Chưa có giá' : money(line.cost)}
                      </small>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
            <p className="cost">{plan.status}</p>
            <small>
              {plan.assumed ? 'Nguyên liệu chưa nhập lượng được tạm tính là đủ. ' : ''}Giá giả lập,
              chưa gồm gia vị. Dầu ăn, muối, đường và nước mắm tùy khẩu vị. Kiểm tra lượng thực tế
              trước khi nấu.
            </small>
            {!planned && !!missing.length && (
              <button
                className="add"
                onClick={() => {
                  add(missing.map(gapLabel))
                  mark(people)
                }}
                disabled={added}
              >
                {added
                  ? 'Đã thêm vào danh sách đi chợ'
                  : '+ Thêm ' + missing.length + ' mục vào danh sách đi chợ'}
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
