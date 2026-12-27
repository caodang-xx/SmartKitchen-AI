import { DishArt } from './DishArt'
import { localAI } from './browserAI'
import { useState } from 'react'
import {
  CalendarDays,
  ShoppingBasket,
  Clock3,
  ArrowUpRight,
  ChevronLeft,
  Users,
  LoaderCircle,
  Check,
  Minus,
  Plus,
  ChefHat,
} from 'lucide-react'
import { api, message, todayVN, requestId } from './api'
import Panel from './Panel'
import { photo, type Dish } from './catalog'
import { money, type Stock } from './planner'
import { guestPlan, type Settings, type MenuState, type Meal, type Schedule } from './menuLogic'

type Props = {
  account: string
  login: () => void
  close: () => void
  dishes: Dish[]
  lots?: import("./api").Lot[]
  stock: Stock
  liked: string[]
  initial: Settings
  state?: MenuState
  save: (state: MenuState) => void
  open: (dish: Dish, meal: Meal, people: number) => void
  shop: (menu: Schedule) => void
}
export default function Menu({
  account,
  login,
  close,
  dishes,
  lots,
  stock,
  liked,
  initial,
  state,
  save,
  open,
  shop,
}: Props) {
  const [form, set] = useState(state?.settings ?? initial)
  const [editing, edit] = useState(!state?.result)
  const [busy, wait] = useState(false)
  const [error, warn] = useState('')
  const choices = [...new Set(dishes.flatMap((d) => d.items))]
  const result = state?.result
  const patch = (values: Partial<Settings>) => {
    set({ ...form, ...values })
    warn('')
  }
  async function submit() {
    wait(true)
    warn('')
    try {
      const data: Schedule = account
        ? await api('meal-plans', 'POST', form, AbortSignal.timeout(20000))
        : guestPlan(form, dishes, stock, liked, todayVN(),lots)
      if (account) data.meals.forEach((meal) => (meal.confirmation = requestId()))
      save({ settings: form, result: data })
      edit(false)
    } catch (e) {
      warn(e instanceof DOMException ? 'Chưa nhận được thực đơn. Vui lòng thử lại.' : message(e))
    } finally {
      wait(false)
    }
  }
  const settings = state?.settings ?? form
  const price = (n: number | null) => (n === null ? 'Chưa đủ giá' : money(n))
  const dateLabel = (date: string) =>
    new Date(date + 'T00:00:00').toLocaleDateString('vi-VN', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
    })
  return (
    <Panel
      key={editing ? 'plan' : 'calendar'}
      title={editing ? 'Lập thực đơn' : 'Thực đơn ' + settings.days + ' ngày'}
      eyebrow={account ? 'Từ tủ lạnh của bạn' : 'Bếp nhà · Bản khách'}
      kind={editing ? 'setup' : 'itinerary'}
      close={close}
    >
      {editing ? (
        <form
          className="menu-form"
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
        >
          <fieldset disabled={busy}>
            <div className="schedule-intro">
              <CalendarDays size={26} />
              <div>
                <b>Mỗi ngày một món</b>
                <p>Bắt đầu hôm nay, gộp nguyên liệu cho một lần đi chợ.</p>
              </div>
            </div>
            <div className="switch-days" role="group" aria-label="Số ngày">
              {[1, 3, 7].map((days) => (
                <button
                  type="button"
                  aria-pressed={form.days === days}
                  key={days}
                  onClick={() => patch({ days, max_repeats: Math.min(days, form.max_repeats) })}
                >
                  {days} ngày
                </button>
              ))}
            </div>
            <div className="row count-step">
              <b>
                <Users size={18} />
                Số người ăn
              </b>
              <div>
                <button
                  type="button"
                  aria-label="Bớt người"
                  disabled={form.people <= 1}
                  onClick={() => patch({ people: form.people - 1 })}
                >
                  <Minus size={16} />
                </button>
                <strong>{form.people}</strong>
                <button
                  type="button"
                  aria-label="Thêm người"
                  disabled={form.people >= 20}
                  onClick={() => patch({ people: form.people + 1 })}
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
            <label>
              Ngân sách mua thêm cho cả lịch (đ)
              <input
                type="number"
                min={0}
                max={100000000}
                inputMode="numeric"
                placeholder="Không giới hạn"
                value={form.budget ?? ''}
                onChange={(e) =>
                  patch({ budget: e.target.value === '' ? null : Number(e.target.value) })
                }
              />
            </label>
            <div className="menu-pair">
              <label>
                Thời gian mỗi món
                <select
                  value={form.max_minutes}
                  onChange={(e) => patch({ max_minutes: +e.target.value })}
                >
                  {[10, 15, 20, 30, 45, 60, 120].map((t) => (
                    <option key={t} value={t}>
                      Tối đa {t} phút
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Giới hạn mỗi món
                <select
                  value={form.max_repeats}
                  onChange={(e) => patch({ max_repeats: +e.target.value })}
                >
                  {Array.from({ length: form.days }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i ? i + 1 + ' lần' : 'Không lặp'}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <details className="avoid">
              <summary>Nguyên liệu muốn tránh ({form.avoid.length})</summary>
              <div className="pills">
                {choices.map((name) => (
                  <button
                    type="button"
                    key={name}
                    aria-pressed={form.avoid.includes(name)}
                    onClick={() =>
                      patch({
                        avoid: form.avoid.includes(name)
                          ? form.avoid.filter((i) => i !== name)
                          : [...form.avoid, name],
                      })
                    }
                  >
                    {form.avoid.includes(name) && <Check size={14} />}
                    {name}
                  </button>
                ))}
              </div>
              <small>Chỉ lọc nguyên liệu trong công thức, chưa kiểm tra gia vị.</small>
            </details>
            {(account || lots?.some(l => l.expiry)) && <label className="prefer"><input type="checkbox" checked={!!form.prioritize_expiry} onChange={e=>patch({prioritize_expiry:e.target.checked})}/>Ưu tiên đồ sắp hết hạn khi cùng chi phí</label>}
            <label className="prefer">
              <input
                type="checkbox"
                checked={form.personalize}
                onChange={(e) => patch({ personalize: e.target.checked })}
              />
              Ưu tiên món đã lưu khi cùng chi phí
            </label>
            {lots ? <small>Ghép từng ngày, dùng lô gần hết hạn trước và bỏ qua lô đã quá hạn vào ngày nấu. Lập lịch chưa trừ kho.</small> : account ? (
              <small>Dùng số lượng và hạn sử dụng trong tủ lạnh. Lập lịch chưa trừ kho.</small>
            ) : (
              <small>
                Bản khách ghép từng ngày, chỉ tính lượng bạn đã nhập.{' '}
                {!localAI && !window.kitchenImages && location.protocol !== 'file:' && (
                  <>
                    <button type="button" onClick={login}>
                      Đăng nhập
                    </button>{' '}
                    để tối ưu cả lịch theo hạn dùng trong tủ lạnh.
                  </>
                )}
              </small>
            )}
            {error && <p role="alert">{error}</p>}
            <button className="solid full">
              {busy ? <LoaderCircle className="spinning" /> : <CalendarDays />}
              {busy ? 'Đang xếp món…' : 'Tạo thực đơn ' + form.days + ' ngày'}
            </button>
            {result && (
              <button
                type="button"
                className="manual"
                onClick={() => {
                  set(settings)
                  edit(false)
                  warn('')
                }}
              >
                Quay lại thực đơn
              </button>
            )}
          </fieldset>
        </form>
      ) : (
        result && (
          <div className="menu-content">
            <div className="row menu-toolbar">
              <button onClick={() => edit(true)}>
                <ChevronLeft size={16} />
                Điều chỉnh
              </button>
              <span>
                {settings.people} người · {settings.max_minutes} phút/món
              </span>
            </div>
            {(state?.stale || result.meals[0].date !== todayVN()) && (
              <p role="alert">
                Ngày hoặc nguyên liệu đã thay đổi. Hãy lập lại lịch để cập nhật lượng cần mua.
              </p>
            )}
            <button
              className="jump-cart"
              onClick={(e) =>
                e.currentTarget
                  .closest('dialog')
                  ?.querySelector('aside')
                  ?.scrollIntoView({ block: 'start' })
              }
            >
              <ShoppingBasket size={16} />
              {result.shopping.length} loại cần mua · {price(result.estimated_vnd)}
            </button>
            <div className="plan-grid">
              <div className="meal-days">
                {result.meals.map((meal, index) => {
                  const dish = dishes.find((d) => d.name === meal.dish)
                  const buy = meal.items.filter((i) => i.buy)
                  return (
                    <div
                      key={meal.date}
                      className="meal-day"
                      style={{ animationDelay: index * 55 + 'ms' }}
                    >
                      <div className="day-date">
                        {!index && meal.date === todayVN() ? 'Hôm nay · ' : ''}
                        {dateLabel(meal.date)}
                      </div>
                      <button
                        disabled={!dish}
                        onClick={() => dish && open(dish, meal, settings.people)}
                      >
                        {photo(meal.dish) ? <img src={photo(meal.dish)} alt="" /> : dish ? <DishArt dish={dish}/> : <ChefHat />}
                        <span>
                          <b>{meal.dish}</b>
                          <span className="meal-min">
                            <Clock3 size={13} />
                            {meal.minutes} phút
                          </span>
                          <span className={buy.length && !meal.cooked ? 'buy' : 'enough'}>
                            {meal.cooked
                              ? '✓ Đã nấu'
                              : buy.length
                                ? 'Mua thêm ' + buy.map((i) => i.name.toLowerCase()).join(', ')
                                : 'Đủ nguyên liệu'}
                          </span>
                        </span>
                        <ArrowUpRight size={17} />
                      </button>
                    </div>
                  )
                })}
              </div>
              <aside className="menu-cart">
                <div className="cart-head">
                  <ShoppingBasket size={21} />
                  Cần mua thêm
                </div>
                {result.shopping.map((i) => (
                  <div className="row grocery" key={i.name}>
                    <span>
                      {i.name}
                      <span>
                        {i.amount.toLocaleString('vi-VN')} {i.unit}
                      </span>
                    </span>
                    <b>{price(i.cost)}</b>
                  </div>
                ))}
                {!result.shopping.length && <p>Đã có đủ nguyên liệu cho cả lịch.</p>}
                <div className="menu-total">
                  <span>Tổng dự kiến</span>
                  <strong>{price(result.estimated_vnd)}</strong>
                </div>
                {settings.budget !== null && <p>Ngân sách {money(settings.budget)}</p>}
                <small>
                  Giá mẫu, chưa gồm gia vị.{' '}
                  {account && !result.optimal ? 'Chưa xác định được giá thấp nhất.' : ''}
                  {!!result.ignored_lot_ids.length &&
                    ' Đã bỏ qua ' + result.ignored_lot_ids.length + ' lô quá hạn hoặc khác đơn vị.'}
                </small>
                {!!result.expiring_unused?.length && <div className="expiry-note"><strong>Còn dư khi đến hạn</strong>{result.expiring_unused.map(lot=><p key={lot.lot_id}>{dateLabel(lot.expiry)} · {lot.name} còn {lot.remaining} {lot.unit}</p>)}</div>}
                {!!result.shopping.length && (
                  <>
                    <button className="solid full" onClick={() => shop(result)}>
                      <ShoppingBasket />
                      Thêm vào Đi chợ
                    </button>
                    <small>Thay phần thực đơn cũ, giữ các món thêm riêng.</small>
                  </>
                )}
              </aside>
            </div>
          </div>
        )
      )}
    </Panel>
  )
}
