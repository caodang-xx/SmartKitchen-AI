import { matcher } from "./recipeSearch"
import { LocalFridge, useLocalLots } from './LocalFridge'
import { Expenses } from './Expenses'
import { DishArt } from './DishArt'
import { localAI } from './browserAI'
import { availableStock, assess, fits, gapLabel, unit, type Stock } from './planner'
import RecipeLab from './cooking/RecipeLab'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  CalendarDays,
  ScanLine,
  ArrowUpRight,
  ChefHat, Search,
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
import { asset, aliases, photo, rank, type Dish } from './catalog'
import { useSaved } from './useSaved'
import SearchBox from './SearchBox'
import Fridge, { type FridgeHandle } from './Fridge'
import Camera from './Camera'
import Menu from './Menu'
import { api, message, todayVN, type Lot } from './api'
import { menuList, menuPrefix, type MenuState, type Meal } from './menuLogic'
import Cooking from './Cooking'
import './style.css'
import './workspace.css'

const offline = localAI || location.protocol === 'file:' || !!window.kitchenImages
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
  const [budget, setBudget] = useState<number | null>(null)
  const [avoid, setAvoid] = useState<string[]>([])
  const [manual, setStock] = useState<Stock>({})
  const fridgeStore = useLocalLots(offline)
  const [day,setDay] = useState(todayVN)
  useEffect(()=>{
    if(!offline) return
    const refresh=()=>setDay(todayVN())
    const timer=setInterval(refresh,30000)
    window.addEventListener('focus',refresh)
    return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh)}
  },[])
  const stored = availableStock(fridgeStore.lots,day)
  const stock = {...manual,...stored}
  for (const lot of fridgeStore.lots) stock[lot.name] = stored[lot.name] ?? 0
  const [account, setAccount] = useState('')
  const [mode, panel] = useState<'camera' | 'menu' | null>(null)
  const [menu, setMenu] = useState<MenuState>()
  const [planned, selectMeal] = useState<Meal>()
  const [copyStatus, setCopyStatus] = useState('')
  const [notice, notify] = useState('')
  const [profileLikes, likes] = useState<string[]>([])
  const [syncing, sync] = useState(false)
  const fridge = useRef<FridgeHandle>(null)
  const lastStock = useRef('')
  const accountRef = useRef('')
  const [names, setNames] = useState<string[]>([])
  const guestPantry = useSaved('sk-pantry', [])
  const pantry = account ? { values: names, replace: setNames } : guestPantry
  const guestLikes = useSaved('sk-favorites', [])
  const favorites = account
    ? {
        values: profileLikes,
        toggle: async (dish: string) => {
          const favorite = !profileLikes.includes(dish)
          sync(true)
          try {
            await api('favorites', 'PUT', { dish, favorite })
            if (accountRef.current === account)
              likes(favorite ? [...profileLikes, dish] : profileLikes.filter((i) => i !== dish))
          } catch (e) {
            notify(message(e))
          } finally {
            sync(false)
          }
        },
      }
    : guestLikes
  const cart = useSaved('sk-shopping', [], account)
  const checked = useSaved('sk-purchased', [], account)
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

  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => notify(''), 4500)
    return () => clearTimeout(id)
  }, [notice])
  useEffect(() => {
    if (account && menu) {
      try {
        sessionStorage.setItem('sk-menu:' + account, JSON.stringify(menu))
      } catch {
        /* use memory only */
      }
    }
  }, [account, menu])
  function session(email: string) {
    if (accountRef.current === email) return
    if (accountRef.current) {
      try {
        for (const name of ['sk-menu', 'sk-shopping', 'sk-purchased'])
          sessionStorage.removeItem(name + ':' + accountRef.current)
      } catch {
        /* session unavailable */
      }
    }
    accountRef.current = email
    setAccount(email)
    likes([])
    setMenu(undefined)
    setNames([])
    setStock({})
    lastStock.current = ''
    if (!email) {
      panel(null)
      show(null)
      selectMeal(undefined)
    }
    if (email) {
      try {
        const recent = JSON.parse(sessionStorage.getItem('sk-menu:' + email) ?? 'null')
        if (recent?.result?.meals?.length && recent.settings) setMenu(recent)
      } catch {
        /* start a fresh menu */
      }
    }
    if (email)
      api('favorites')
        .then((data) => {
          if (accountRef.current === email) likes(data)
        })
        .catch((e) => notify(message(e)))
  }
  useEffect(()=>{
    if(offline) setMenu(m=>m && {...m, stale:true})
  },[day,fridgeStore.lots])
  function saveLocal(next:Lot[]) {
    if(!fridgeStore.save(next)) return false
    const removed=fridgeStore.lots.filter(l=>!next.some(n=>n.name===l.name)).map(l=>l.name)
    if(removed.length) change(pantry.values.filter(n=>!removed.includes(n)))
    setStock(prev=>Object.fromEntries(Object.entries(prev).filter(([n])=>!next.some(l=>l.name===n))))
    return true
  }
  function inventoryChanged(lots: Lot[]) {
    const signature = JSON.stringify(lots.map((l) => [l.id, l.amount, l.name, l.unit, l.expiry]))
    setMenu((m) => (m && m.inventory !== signature ? { ...m, stale: true } : m))
    lastStock.current = signature
  }
  function useLots(lots: Lot[]) {
    const amounts = availableStock(lots, todayVN())
    const items = Object.keys(amounts).filter((n) => ingredients.includes(n))
    reset()
    change(items)
    setStock(amounts)
    if (items.length) reveal()
  }
  async function reloadStock() {
    try {
      const lots: Lot[] = await api('inventory')
      if (accountRef.current !== account) return
      inventoryChanged(lots)
      useLots(lots)
    } catch {
      notify('Đã lưu. Mở Tủ lạnh để cập nhật số lượng.')
    }
  }
  function login() {
    fridge.current?.open(true)
  }
  function startMenu() {
    panel('menu')
  }
  function startScan() {
    panel('camera')
  }
  const categories: Record<string, (d: Dish) => boolean> = {
    'Tất cả': () => true,
    'Món mặn': (d) =>
      d.items.some((i) => ['Thịt lợn', 'Thịt gà', 'Thịt bò', 'Cá', 'Tôm', 'Trứng', 'Đậu phụ'].includes(i)) &&
      !/^(Canh|Cháo|Bún)/.test(d.name),
    'Món bún': (d) => d.items.includes('Bún'),
    'Món xào': (d) => d.name.includes('xào'),
    'Món canh': (d) => d.name.startsWith('Canh'),
    'Cơm & cháo': (d) => d.items.includes('Cơm'),
  }
  const selected = pantry.values
  const [query,setQuery] = useState('')
  const matches = matcher(query)
  const results = dishes
    .filter(d => {
      const text = ([d.name,...d.items,...d.items.map(i=>aliases[i] ?? '')].join(' '))
      return matches(text)
    })
    .map((d) => ({ ...d, plan: assess(d, people, selected, stock) }))
    .filter((d) => fits(d.plan, budget, avoid))
    .filter((d) =>
      saved
        ? favorites.values.includes(d.name)
        : !selected.length || d.items.some((item) => selected.includes(item)),
    )
    .filter(
      (d) =>
        categories[category](d) &&
        (!limit || d.time <= limit) &&
        (!ready || !d.plan.missing.length),
    )
    .sort(
      (a, b) =>
        (selected.length || budget !== null
          ? a.plan.missing.length - b.plan.missing.length ||
            (a.plan.cost ?? Infinity) - (b.plan.cost ?? Infinity) ||
            a.time - b.time
          : 0) || rank(a) - rank(b),
    )
  const readyCount = results.filter((d) => !d.plan.missing.length).length
  function reset() {
    setQuery('')
    choose('Tất cả')
    setLimit(0)
    setReady(false)
    setBudget(null)
    setAvoid([])
  }
  function change(items: string[]) {
    if (!account) setMenu((m) => m && { ...m, stale: true })
    setStock((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([name]) => items.includes(name))),
    )
    pantry.replace(items)
    setSaved(false)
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
    const prefix = current?.name + ' · '
    items = items.map((i) => prefix + i)
    cart.replace([...new Set([...cart.values.filter((v) => !v.startsWith(prefix)), ...items])])
    checked.replace(checked.values.filter((i) => !i.startsWith(prefix)))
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
              control={fridge}
              accountChanged={session}
              stockChanged={inventoryChanged}
              scan={startScan}
              ingredients={ingredients}
              apply={(items, amounts) => {
                change(items)
                setStock(amounts ?? {})
                if (items.length) reveal()
              }}
            />
          )}
          <button className="nav-btn" onClick={startMenu}>
            <CalendarDays size={18} />
            Thực đơn
          </button>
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
              <p>Chọn nguyên liệu đang có, tìm món Việt và lên thực đơn vừa túi tiền.</p>
              <SearchBox
                ingredients={ingredients}
                selected={selected}
                change={change}
                reveal={reveal}
              />
              <div className="hero-tools">
                <button className="scan-action" onClick={startScan}>
                  <ScanLine size={19} />
                  {offline && !localAI ? 'Chụp nguyên liệu' : 'Quét nguyên liệu'}
                </button>
                <button className="plan-action" onClick={startMenu}>
                  <CalendarDays size={18} />
                  {menu?.result ? 'Xem thực đơn' : 'Lập thực đơn'}
                </button>
              </div>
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
              {(ready || limit > 0 || budget !== null || avoid.length > 0) && (
                <sup>
                  {+ready + Number(limit > 0) + Number(budget !== null) + Number(avoid.length > 0)}
                </sup>
              )}
            </button>
          </div>
          <div className="dish-search">
            <Search size={19}/>
            <input aria-label="Tìm món hoặc nguyên liệu" placeholder="Tìm món hoặc nguyên liệu, ví dụ khổ qua…" value={query} onChange={e=>setQuery(e.target.value)}/>
            {query && <button aria-label="Xóa tìm kiếm" onClick={()=>setQuery('')}><X size={18}/></button>}
          </div>
          {selected.length > 0 && results.length > 0 && (
            <p className="summary" aria-live="polite">
              <strong>{readyCount} món có thể nấu</strong>
              {readyCount < results.length && (
                <> · {results.length - readyCount} món cần mua hoặc kiểm tra</>
              )}
              {selected.some((name) => !Object.hasOwn(stock, name)) && (
                <span style={{ display: 'block', fontSize: 13 }}>
                  Tạm tính đủ với nguyên liệu chưa nhập lượng.
                </span>
              )}
            </p>
          )}
          {selected.length > 0 && (
            <details className="amount-panel">
              <summary>Điều chỉnh lượng đang có · {people} người</summary>
              <p>
                Lượng dùng cho lần tìm này. Để trống nếu tạm tính là đủ. Tải lại trang sẽ xóa định
                lượng.
              </p>
              <div>
                {selected.map((name) => (
                  <label key={name}>
                    {name}
                    <input
                      type="number"
                      min="0"
                      max="1000000"
                      readOnly={fridgeStore.lots.some(l=>l.name===name)}
                      title={fridgeStore.lots.some(l=>l.name===name)?'Sửa lượng trong Tủ lạnh':undefined}
                      aria-label={'Lượng ' + name}
                      placeholder={stock[name] === null ? 'Kiểm tra' : 'Tạm đủ'}
                      value={stock[name] ?? ''}
                      onChange={(e) => {
                        const next = { ...manual }
                        if (e.target.value === '') delete next[name]
                        else
                          next[name] = Math.min(
                            1000000,
                            Math.max(0, Math.floor(Number(e.target.value))),
                          )
                        setStock(next)
                        if (!account) setMenu((m) => m && { ...m, stale: true })
                      }}
                    />
                    {unit(name)}
                  </label>
                ))}
              </div>
            </details>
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
                <input type="checkbox" checked={ready} onChange={() => setReady(!ready)} /> Chỉ món
                đủ nguyên liệu
              </label>
              <label>
                Tiền mua thêm (đ)
                <input
                  className="budget"
                  type="number"
                  min="0"
                  step="1000"
                  placeholder="Không giới hạn"
                  value={budget ?? ''}
                  onChange={(e) =>
                    setBudget(e.target.value === '' ? null : Math.max(0, Number(e.target.value)))
                  }
                />
              </label>
              <details className="exclude">
                <summary>Loại trừ nguyên liệu ({avoid.length})</summary>
                <div className="pills">
                  {ingredients.map((name) => (
                    <button
                      key={name}
                      aria-pressed={avoid.includes(name)}
                      onClick={() =>
                        setAvoid(
                          avoid.includes(name) ? avoid.filter((n) => n !== name) : [...avoid, name],
                        )
                      }
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </details>
              <button onClick={reset}>Đặt lại</button>
              <p className="price-note">
                Giá giả lập, tính theo lượng mua lẻ, chưa gồm gia vị. Khi đặt ngân sách, món thiếu
                giá hoặc không đổi được đơn vị sẽ bị ẩn. Chỉ lọc các nguyên liệu được liệt kê.
              </p>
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
                        <DishArt dish={dish}/>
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
                        dish.plan.missing.length ? (
                          dish.plan.missing.map(gapLabel).join(' · ')
                        ) : (
                          <b>
                            <Check size={15} /> {dish.plan.status}
                          </b>
                        )
                      ) : (
                        dish.items.join(' · ')
                      )}
                    </span>
                    {(selected.length > 0 || budget !== null) && dish.plan.missing.length > 0 && (
                      <span className="cost">
                        {dish.plan.status}
                        {dish.plan.cost !== null ? ' · Giá mẫu' : ''}
                      </span>
                    )}
                  </button>
                  <button
                    className="heart"
                    aria-label={'Lưu ' + dish.name}
                    aria-pressed={liked}
                    disabled={syncing}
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
      {notice && (
        <button className="sk-notice" role="status" onClick={() => notify('')}>
          {notice}
          <X size={17} />
        </button>
      )}
      {mode === 'camera' && (
        <Camera
          account={account}
          login={login}
          close={() => panel(null)}
          ingredients={ingredients}
          saved={(lots) => {
            if(offline){
              const id=Math.max(Date.now(),...fridgeStore.lots.map(l=>l.id!+1))
              const next=[...fridgeStore.lots,...lots.map((l,i)=>({...l,id:id+i}))]
              if(!saveLocal(next)) throw Error('Không thể lưu vào tủ lạnh.')
              panel(null)
              change([...new Set([...selected,...lots.map(l=>l.name)])])
              reset()
              reveal()
              return
            }
            panel(null)
            if (account) {
              notify('Đã lưu ' + lots.length + ' lô vào tủ lạnh.')
              void reloadStock()
            } else {
              const added = availableStock(lots, todayVN())
              const items = [...new Set([...selected, ...Object.keys(added)])]
              reset()
              change(items)
              setStock({ ...stock, ...added })
              reveal()
            }
          }}
        />
      )}
      {mode === 'menu' && (
        <Menu
          account={account}
          login={login}
          close={() => panel(null)}
          dishes={dishes}
          lots={offline?fridgeStore.lots:undefined}
          stock={stock}
          liked={favorites.values}
          state={menu}
          save={(value) => {
            if (accountRef.current === account) setMenu({ ...value, inventory: lastStock.current })
          }}
          initial={{
            days: 3,
            people,
            budget,
            avoid,
            max_minutes: limit || 60,
            max_repeats: 1,
            personalize: false,
          }}
          open={(dish, meal, n) => {
            selectMeal(meal)
            show(dish)
            setPeople(n)
          }}
          shop={(schedule) => {
            const items = menuList(schedule)
            cart.replace([...cart.values.filter((v) => !v.startsWith(menuPrefix)), ...items])
            checked.replace(
              checked.values.filter((v) => !v.startsWith(menuPrefix) || items.includes(v)),
            )
            shopping.current?.showModal()
          }}
        />
      )}
      <RecipeLab />
      <footer className="wrap row">
        <span>
          SmartKitchen · {localAI ? 'AI trên thiết bị' : local ? 'Bản cục bộ' : 'Bếp nhà'}
        </span>
        {localAI && <a href="/SmartKitchen-offline.html" download>Tải bản ngoại tuyến · nhập tay</a>}
        <button onClick={home}>Về đầu trang ↑</button>
      </footer>
      {current && (
        <Cooking
          localStock={offline ? {lots: fridgeStore.lots, save: next => {
            if (!saveLocal(next)) return false
            if (planned) {
              selectMeal({...planned, cooked:true})
              setMenu(m => m?.result ? {...m, stale:true, result:{...m.result,
                meals:m.result.meals.map(meal => meal.date === planned.date && meal.dish === planned.dish
                  ? {...meal,cooked:true} : meal)}} : m)
            }
            return true
          }} : undefined}
          dish={current}
          people={people}
          setPeople={setPeople}
          plan={
            planned
              ? assess(
                  current,
                  people,
                  current.items,
                  Object.fromEntries(planned.items.map((i) => [i.name, i.amount - i.buy])),
                  true,
                )
              : assess(current, people, selected, stock)
          }
          account={account}
          planned={planned}
          refresh={async () => {
            if (planned && accountRef.current === account)
              setMenu((prev) =>
                prev?.result
                  ? {
                      ...prev,
                      result: {
                        ...prev.result,
                        meals: prev.result.meals.map((m) =>
                          m.confirmation === planned.confirmation ? { ...m, cooked: true } : m,
                        ),
                      },
                    }
                  : prev,
              )
            await reloadStock()
          }}
          add={add}
          close={() => {
            show(null)
            selectMeal(undefined)
          }}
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
      <dialog ref={shopping} aria-label="Đi chợ" onClose={() => setCopyStatus('')}>
        <div className="cook-inner">
          <div className="row">
            <h2>Danh sách đi chợ</h2>
            <button aria-label="Đóng" onClick={() => shopping.current?.close()}>
              <X />
            </button>
          </div>
          <Expenses key={account} account={account}/>
          {cart.values.length === 0 ? (
            <p className="mt-5">Mở công thức và thêm nguyên liệu còn thiếu để tạo danh sách.</p>
          ) : (
            <>
              <small>
                Mục “Thực đơn” đã gộp lượng thiếu cho cả lịch. Các món thêm riêng được tính độc lập.
                Đánh dấu đã mua chưa tự nhập kho.
              </small>
              <button className="action" disabled={cart.values.every(item => checked.values.includes(item))}
                onClick={async () => {
                  const pending = cart.values.filter(item => !checked.values.includes(item))
                  try {
                    await navigator.clipboard.writeText(['Danh sách đi chợ', ...pending.map(item => '• ' + item)].join('\n'))
                    setCopyStatus('Đã sao chép ' + pending.length + ' mục cần mua.')
                  } catch {
                    setCopyStatus('Trình duyệt chặn sao chép. Hãy chọn nội dung bên dưới để sao chép thủ công.')
                  }
                }}>Sao chép mục chưa mua</button>
              <div role="status">{copyStatus}</div>
              {cart.values.map((item) => (
                <label className="shopping-item" key={item}>
                  <input
                    type="checkbox"
                    checked={checked.values.includes(item)}
                    onChange={() => { setCopyStatus(''); checked.toggle(item) }}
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
          <LocalFridge ingredients={ingredients} {...fridgeStore} save={saveLocal}
            scan={()=>{cold.current?.close();startScan()}}
            apply={()=>{
              cold.current?.close()
              reset()
              change(Object.keys(availableStock(fridgeStore.lots,todayVN())))
              reveal()
            }}/>
        </div>
      </dialog>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<Kitchen />)
