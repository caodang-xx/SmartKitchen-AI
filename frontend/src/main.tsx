import RecipeLab from './cooking/RecipeLab'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUpRight,
  ChefHat,
  Check,
  ChevronDown,
  Clock3,
  Compass,
  Heart,
  Minus,
  Plus,
  Refrigerator,
  ShoppingBasket,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react'
import sample from './dishes.json'
import { asset, photo, rank, type Dish } from './catalog'
import { useSaved } from './useSaved'
import SearchBox from './SearchBox'
import Fridge from './Fridge'
import Cooking from './Cooking'
import './style.css'

const offline = location.protocol === 'file:'
const scrollTo = (el: Element | null) =>
  el?.scrollIntoView({
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
function Kitchen() {
  const [dishes, setDishes] = useState(sample)
  const [people, setPeople] = useState(2)
  const [current, show] = useState<Dish | null>(null)
  const [limit, setLimit] = useState(0)
  const [saved, setSaved] = useState(false)
  const [ready, setReady] = useState(false)
  const [category, choose] = useState('Tất cả')
  const [filters, toggleFilters] = useState(false)
  const [local, setLocal] = useState(offline)
  const pantry = useSaved('sk-pantry', [])
  const favorites = useSaved('sk-favorites', [])
  const cart = useSaved('sk-shopping', [])
  const checked = useSaved('sk-purchased', [])
  const ingredients = [...new Set(dishes.flatMap((d) => d.items))]
  const list = useRef<HTMLElement>(null)
  const shopping = useRef<HTMLDialogElement>(null)
  const cold = useRef<HTMLDialogElement>(null)
  const servings = useRef<HTMLDialogElement>(null)
  const featured = dishes.find((d) => d.name === 'Cơm rang trứng') ?? sample[10]

  useEffect(() => {
    if (offline) return
    fetch('/api/recipes', { signal: AbortSignal.timeout(5000) })
      .then((r) => r.json())
      .then((data) => {
        if (!Array.isArray(data) || !data.length) throw Error()
        setDishes(data)
      })
      .catch(() => setLocal(true))
  }, [])

  const categories: Record<string, (d: Dish) => boolean> = {
    'Tất cả': () => true,
    'Món mặn': (d) =>
      d.items.some((i) => ['Thịt lợn', 'Thịt gà', 'Tôm', 'Trứng', 'Đậu phụ'].includes(i)) &&
      !/^(Canh|Cháo)/.test(d.name),
    'Món xào': (d) => d.name.includes('xào'),
    'Món canh': (d) => d.name.startsWith('Canh'),
    'Cơm & cháo': (d) => d.items.includes('Cơm'),
  }
  const selected = pantry.values
  const results = dishes
    .map((d) => ({ ...d, missing: d.items.filter((i) => !selected.includes(i)) }))
    .filter((d) =>
      saved ? favorites.values.includes(d.name) : !selected.length || d.missing.length < d.items.length,
    )
    .filter(
      (d) => categories[category](d) && (!limit || d.time <= limit) && (!ready || !d.missing.length),
    )
    .sort(
      (a, b) =>
        (selected.length ? a.missing.length - b.missing.length || a.time - b.time : 0) ||
        rank(a) - rank(b),
    )
  const readyCount = results.filter((d) => !d.missing.length).length
  function reset() {
    choose('Tất cả')
    setLimit(0)
    setReady(false)
  }
  function change(items: string[]) {
    pantry.replace(items)
    setSaved(false)
    reset()
  }
  function reveal() {
    setSaved(false)
    requestAnimationFrame(() => scrollTo(list.current))
  }
  function home() {
    setSaved(false)
    reset()
    scrollTo(document.body)
  }
  function add(items: string[]) {
    cart.replace([...new Set([...cart.values, ...items])])
    checked.replace(checked.values.filter((i) => !items.includes(i)))
  }

  return (
    <>
      <header className="wrap top">
        <button className="logo" onClick={home}>
          <ChefHat size={34} strokeWidth={2.4} />
          <span>
            Smart<span>Kitchen</span>
          </span>
        </button>
        <nav aria-label="Điều hướng chính">
          <button className="nav-btn" aria-pressed={!saved} onClick={home}>
            <Compass size={18} />
            Khám phá
          </button>
          {offline ? (
            <button className="nav-btn" onClick={() => cold.current?.showModal()}>
              <Refrigerator size={18} />
              Tủ lạnh
            </button>
          ) : (
            <Fridge
              ingredients={ingredients}
              apply={(items) => {
                change(items)
                if (items.length) reveal()
              }}
            />
          )}
          <button
            className="nav-btn"
            aria-pressed={saved}
            onClick={() => {
              setSaved(true)
              reset()
              scrollTo(list.current)
            }}
          >
            <Heart size={18} />
            Đã lưu{favorites.values.length > 0 && <sup>{favorites.values.length}</sup>}
          </button>
          <button className="nav-btn" onClick={() => shopping.current?.showModal()}>
            <ShoppingBasket size={19} />
            Đi chợ{cart.values.length > 0 && <sup>{cart.values.length}</sup>}
          </button>
        </nav>
        <button className="party" onClick={() => servings.current?.showModal()}>
          <Users size={18} />
          {people} người
          <ChevronDown size={15} />
        </button>
      </header>
      <main>
        <section className="hero">
          <div className="wrap splash">
            <div className="intro">
              <h1>
                Hôm nay <em>ăn gì?</em>
              </h1>
              <p>Chọn đồ có sẵn trong bếp để tìm món và xem cần mua thêm gì.</p>
              <SearchBox
                ingredients={ingredients}
                selected={selected}
                change={change}
                reveal={reveal}
              />
            </div>
            <button
              className="cover"
              aria-label="Mở công thức cơm rang trứng"
              onClick={() => show(featured)}
            >
              <img
                src={asset('/food/cover.webp')}
                alt="Cơm rang trứng"
                className="cover-photo"
                fetchPriority="high"
              />
              <span className="dish-tag">
                {featured.name}
                <ArrowUpRight size={17} />
              </span>
            </button>
          </div>
        </section>
        <section className="wrap collection" ref={list}>
          <div className="row results-heading">
            <h2 aria-live="polite">
              {saved ? 'Món đã lưu' : selected.length ? 'Món từ bếp của bạn' : 'Khám phá món ngon'}
              <small>{results.length}</small>
            </h2>
            <button
              className="filter-toggle"
              aria-expanded={filters}
              onClick={() => toggleFilters(!filters)}
            >
              <SlidersHorizontal size={17} /> Bộ lọc
              {(ready || limit > 0) && <sup>{+ready + Number(limit > 0)}</sup>}
            </button>
          </div>
          {selected.length > 0 && results.length > 0 && (
            <p className="summary" aria-live="polite">
              <strong>{readyCount} món đủ loại nguyên liệu</strong>
              {readyCount < results.length && <> · {results.length - readyCount} món cần mua thêm</>}
            </p>
          )}
          {filters && (
            <div className="filter-panel">
              <label>
                Thời gian nấu{' '}
                <select value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
                  <option value={0}>Không giới hạn</option>
                  {[10, 15, 20, 30].map((t) => (
                    <option key={t} value={t}>
                      Tối đa {t} phút
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <input type="checkbox" checked={ready} onChange={() => setReady(!ready)} /> Chỉ món đủ
                nguyên liệu
              </label>
              <button onClick={reset}>Đặt lại</button>
            </div>
          )}
          <div className="tabs">
            {Object.keys(categories).map((c) => (
              <button key={c} aria-pressed={category === c} onClick={() => choose(c)}>
                {c}
              </button>
            ))}
            {selected.length > 0 && (
              <button className="reset" onClick={() => change([])}>
                Bỏ chọn nguyên liệu <X size={15} />
              </button>
            )}
          </div>
          {!results.length && (
            <div className="empty">
              <ChefHat size={38} />
              <h3>
                {saved && !favorites.values.length ? 'Bạn chưa lưu món nào' : 'Chưa có món phù hợp'}
              </h3>
              <button
                className="go"
                onClick={() => {
                  reset()
                  setSaved(false)
                  if (!selected.length) scrollTo(document.body)
                }}
              >
                Xem thêm món
              </button>
            </div>
          )}
          <div className="recipes" key={String(saved) + category + selected.join() + limit + ready}>
            {results.map((dish, i) => {
              const liked = favorites.values.includes(dish.name)
              return (
                <article key={dish.name} style={{ animationDelay: Math.min(i, 7) * 45 + 'ms' }}>
                  <button
                    className="card-button"
                    onClick={() => show(dish)}
                    aria-label={'Cách nấu ' + dish.name}
                  >
                    <span className="picture">
                      {photo(dish.name) ? (
                        <img src={photo(dish.name)} loading={i < 4 ? 'eager' : 'lazy'} alt="" />
                      ) : (
                        <ChefHat />
                      )}
                      <span className="duration">
                        <Clock3 size={14} />
                        {dish.time} phút
                      </span>
                    </span>
                    <span className="dish-name">
                      {dish.name}
                      <ArrowUpRight size={18} />
                    </span>
                    <span className="meta">
                      {selected.length ? (
                        dish.missing.length ? (
                          'Thiếu ' + dish.missing.join(', ')
                        ) : (
                          <b>
                            <Check size={15} /> Đủ loại nguyên liệu
                          </b>
                        )
                      ) : (
                        dish.items.join(' · ')
                      )}
                    </span>
                  </button>
                  <button
                    className="heart"
                    aria-label={'Lưu ' + dish.name}
                    aria-pressed={liked}
                    onClick={() => favorites.toggle(dish.name)}
                  >
                    <Heart size={19} fill={liked ? 'currentColor' : 'none'} />
                  </button>
                </article>
              )
            })}
          </div>
        </section>
      </main>
      <RecipeLab />
      <footer className="wrap row">
        <span>SmartKitchen · {local ? 'Bản cục bộ' : 'Bếp nhà'}</span>
        <button onClick={home}>Về đầu trang ↑</button>
      </footer>
      {current && (
        <Cooking
          dish={current}
          people={people}
          setPeople={setPeople}
          missing={current.items.filter((i) => !selected.includes(i))}
          add={add}
          close={() => show(null)}
        />
      )}
      <dialog ref={servings} aria-label="Khẩu phần">
        <div className="cook-inner">
          <div className="row">
            <h2>Khẩu phần</h2>
            <button aria-label="Đóng" onClick={() => servings.current?.close()}>
              <X />
            </button>
          </div>
          <div className="quantity">
            <button aria-label="Giảm" disabled={people <= 1} onClick={() => setPeople(people - 1)}>
              <Minus />
            </button>
            <b>{people} người</b>
            <button aria-label="Tăng" disabled={people >= 12} onClick={() => setPeople(people + 1)}>
              <Plus />
            </button>
          </div>
          <button className="action" onClick={() => servings.current?.close()}>
            Xong
          </button>
        </div>
      </dialog>
      <dialog ref={shopping} aria-label="Đi chợ">
        <div className="cook-inner">
          <div className="row">
            <h2>Danh sách đi chợ</h2>
            <button aria-label="Đóng" onClick={() => shopping.current?.close()}>
              <X />
            </button>
          </div>
          {cart.values.length === 0 ? (
            <p className="mt-5">Mở công thức và thêm nguyên liệu còn thiếu để tạo danh sách.</p>
          ) : (
            <>
              {cart.values.map((item) => (
                <label className="shopping-item" key={item}>
                  <input
                    type="checkbox"
                    checked={checked.values.includes(item)}
                    onChange={() => checked.toggle(item)}
                  />
                  <span>{item}</span>
                </label>
              ))}
              <button
                className="action mt-4"
                disabled={!checked.values.length}
                onClick={() => {
                  cart.replace(cart.values.filter((item) => !checked.values.includes(item)))
                  checked.clear()
                }}
              >
                Xóa mục đã mua
              </button>
            </>
          )}
        </div>
      </dialog>
      <dialog ref={cold} aria-label="Tủ lạnh cục bộ">
        <div className="cook-inner">
          <div className="row">
            <h2>Tủ lạnh trên máy</h2>
            <button aria-label="Đóng" onClick={() => cold.current?.close()}>
              <X />
            </button>
          </div>
          <p className="my-4">
            Chọn đồ đang có trong bếp. Để quản lý số lượng và hạn dùng theo tài khoản, hãy chạy bản web
            có máy chủ.
          </p>
          <div className="pills">
            {ingredients.map((item) => (
              <button
                key={item}
                aria-pressed={selected.includes(item)}
                onClick={() => pantry.toggle(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <button
            className="action mt-5"
            onClick={() => {
              cold.current?.close()
              reset()
              reveal()
            }}
          >
            Xem gợi ý
          </button>
        </div>
      </dialog>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<Kitchen />)
