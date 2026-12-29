import { availableStock, type Stock } from './planner'
import { useState, useEffect, useRef } from 'react'
import { Refrigerator, X, Pencil, Trash2, LogOut } from 'lucide-react'

import { api, todayVN, type Lot } from './api'
import { useImperativeHandle, type Ref } from 'react'
import { ScanLine } from 'lucide-react'

export type FridgeHandle = { open: (forLogin?: boolean) => void; refresh: () => Promise<void> }
const blank: Lot = { name: '', amount: 1, unit: 'g', expiry: null }
function remaining(date: string | null) {
  if (!date) return Infinity
  return (Date.parse(date) - Date.parse(todayVN())) / 86400000
}
function expiryLabel(lot: Lot) {
  const n = remaining(lot.expiry)
  if (n < 0) return 'Đã quá hạn'
  if (n === 0) return 'Đến hạn hôm nay'
  return lot.expiry ? 'Còn ' + n + ' ngày' : 'Chưa ghi hạn'
}

export default function Fridge({
  ingredients,
  control,
  accountChanged,
  scan,
  stockChanged,
  apply,
}: {
  control: Ref<FridgeHandle>
  accountChanged: (email: string) => void
  scan: () => void
  stockChanged: (lots: Lot[]) => void
  ingredients: string[]
  apply: (values: string[], amounts?: Stock) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [email, setEmail] = useState('')
  const returnAfterLogin = useRef(false)
  function user(value: string) {
    setEmail(value)
    accountChanged(value)
  }
  function open(forLogin = false) {
    returnAfterLogin.current = forLogin
    ref.current?.showModal()
    if (!busy) void run(load)
  }
  useImperativeHandle(control, () => ({ open, refresh }))

  const [signup, register] = useState(false)
  const [lots, update] = useState<Lot[]>([])
  const [draft, set] = useState<Lot>(blank)
  const [error, warn] = useState('')
  const [busy, wait] = useState(false)
  async function run(job: () => Promise<void>) {
    wait(true)
    warn('')
    try {
      await job()
    } catch (e) {
      warn(
        e instanceof Error && !(e instanceof SyntaxError || e instanceof TypeError)
          ? e.message
          : 'Không kết nối được máy chủ. Hãy chạy FastAPI và Vite.',
      )
      if (e instanceof Error && e.message.includes('đăng nhập lại')) {
        user('')
        update([])
        set(blank)
      }
    } finally {
      wait(false)
    }
  }
  async function refresh() {
    const data = await api('inventory')
    update(data)
    stockChanged(data)
  }
  async function load() {
    set(blank)
    const account = await api('auth/me')
    user(account?.email || '')
    if (account) await refresh()
    else update([])
  }
  useEffect(() => {
    void run(load)
    function end() {
      user('')
      update([])
      set(blank)
      warn('Phiên đã hết hạn. Hãy đăng nhập lại.')
    }
    window.addEventListener('session-ended', end)
    return () => window.removeEventListener('session-ended', end)
  }, [])
  const available = Array.from(
    new Set(
      lots
        .filter((l) => remaining(l.expiry) >= 0 && ingredients.includes(l.name))
        .map((l) => l.name),
    ),
  )
  const soon = lots.filter((l) => remaining(l.expiry) <= 3).length
  return (
    <>
      <button className="nav-btn" onClick={() => open()} disabled={busy}>
        <Refrigerator size={18} />
        <span>Tủ lạnh</span> {soon > 0 && <span className="missing">{soon}</span>}
      </button>
      <dialog aria-label="Tủ lạnh" ref={ref} className="fridge">
        <div className="cook-inner">
          <div className="flex items-center justify-between">
            <h2>{email ? 'Tủ lạnh của tôi' : signup ? 'Tạo tài khoản' : 'Đăng nhập'}</h2>
            <button aria-label="Đóng tủ lạnh" onClick={() => ref.current?.close()}>
              <X size={18} />
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {location.protocol === 'file:' ? (
            <p>Để lưu tủ lạnh theo tài khoản, mở bản web qua Vite và FastAPI theo README.</p>
          ) : !email ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const data = Object.fromEntries(new FormData(e.currentTarget))
                void run(async () => {
                  const account = await api(signup ? 'auth/register' : 'auth/login', 'POST', data)
                  user(account.email)
                  register(false)
                  await refresh()
                  if (returnAfterLogin.current) ref.current?.close()
                })
              }}
            >
              <label>
                Email
                <input type="email" name="email" autoComplete="email" required />
              </label>
              <label>
                Mật khẩu
                <input
                  type="password"
                  name="password"
                  required
                  minLength={8}
                  maxLength={128}
                  placeholder="Ít nhất 8 ký tự"
                  autoComplete={signup ? 'new-password' : 'current-password'}
                />
              </label>
              <button disabled={busy} className="action">
                {signup ? 'Đăng ký' : 'Đăng nhập'}
              </button>
              <button
                type="button"
                onClick={() => {
                  register(!signup)
                  warn('')
                }}
              >
                {signup ? 'Đã có tài khoản? Đăng nhập' : 'Tạo tài khoản mới'}
              </button>
            </form>
          ) : (
            <>
              <div className="flex flex-wrap gap-2 justify-between items-center">
                <p>{email}</p>
                <button
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await api('auth/logout', 'POST')
                      user('')
                      update([])
                      set(blank)
                      apply([])
                    })
                  }
                >
                  <LogOut size={16} />
                  Đăng xuất
                </button>
              </div>
              <button
                className="scan-fridge"
                disabled={busy}
                onClick={() => {
                  ref.current?.close()
                  scan()
                }}
              >
                <ScanLine size={19} /> Quét nguyên liệu từ ảnh
              </button>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const { id, ...body } = draft
                  void run(async () => {
                    await api(id ? 'inventory/' + id : 'inventory', id ? 'PUT' : 'POST', body)
                    set(blank)
                    await refresh()
                  })
                }}
              >
                <label>
                  Nguyên liệu
                  <input
                    required
                    maxLength={60}
                    list="foods"
                    value={draft.name}
                    placeholder="Ví dụ, cà chua"
                    onChange={(e) => {
                      const name = e.target.value
                      set({
                        ...draft,
                        name,
                        unit: name.toLowerCase() === 'trứng' ? 'quả' : draft.unit,
                      })
                    }}
                  />
                </label>
                <datalist id="foods">
                  {ingredients.map((i) => (
                    <option key={i} value={i} />
                  ))}
                </datalist>
                <div className="grid grid-cols-2 gap-3">
                  <label>
                    Số lượng
                    <input
                      type="number"
                      min={1}
                      max={1000000}
                      required
                      value={draft.amount || ''}
                      onChange={(e) => set({ ...draft, amount: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Đơn vị
                    <select
                      value={draft.unit}
                      onChange={(e) => set({ ...draft, unit: e.target.value })}
                    >
                      {['g', 'ml', 'quả', 'bó', 'củ', 'hộp'].map((u) => (
                        <option key={u}>{u}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  Hạn sử dụng (tùy chọn)
                  <input
                    type="date"
                    value={draft.expiry || ''}
                    onChange={(e) => set({ ...draft, expiry: e.target.value || null })}
                  />
                </label>
                <div className="flex gap-2">
                  <button disabled={busy} className="action">
                    {draft.id ? 'Lưu thay đổi' : 'Thêm vào tủ'}
                  </button>
                  {draft.id && (
                    <button type="button" onClick={() => set(blank)}>
                      Hủy
                    </button>
                  )}
                </div>
              </form>
              <h2>{lots.length} lô nguyên liệu</h2>
              {soon > 0 && (
                <p className="soon">{soon} lô đã quá hạn hoặc đến hạn trong 3 ngày tới</p>
              )}
              {lots.map((l) => (
                <div key={l.id} className="lot">
                  <div className="flex-1">
                    <b>
                      {l.name} · {l.amount} {l.unit}
                    </b>
                    <p className={remaining(l.expiry) <= 3 ? 'soon' : ''}>
                      {expiryLabel(l)} {l.expiry && ' · ' + l.expiry.split('-').reverse().join('/')}
                    </p>
                  </div>
                  <button
                    aria-label={'Sửa ' + l.name}
                    onClick={() => {
                      set(l)
                      ref.current?.scrollTo({ top: 0 })
                    }}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    disabled={busy}
                    aria-label={'Xóa ' + l.name}
                    onClick={() => {
                      if (confirm('Xóa lô ' + l.name + '?'))
                        void run(async () => {
                          await api('inventory/' + l.id, 'DELETE')
                          if (l.id === draft.id) set(blank)
                          await refresh()
                        })
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <small>
                Chọn các loại đã có trong công thức, bỏ qua lô quá hạn. Cộng các lô cùng đơn vị. Bấm
                lại sau mỗi lần sửa tủ để cập nhật gợi ý.
              </small>
              <button
                className="action"
                disabled={!available.length || busy}
                onClick={() => {
                  const today = todayVN()
                  apply(
                    available,
                    availableStock(
                      lots.filter((l) => available.includes(l.name)),
                      today,
                    ),
                  )
                  ref.current?.close()
                }}
              >
                Gợi ý từ {available.length} loại nguyên liệu
              </button>
            </>
          )}
        </div>
      </dialog>
    </>
  )
}
