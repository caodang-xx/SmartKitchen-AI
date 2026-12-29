import { matcher } from "./recipeSearch"
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Plus, Search, X } from 'lucide-react'
import { aliases } from './catalog'

type Props = {
  ingredients: string[]
  selected: string[]
  change: (items: string[]) => void
  reveal: () => void
}

const quick = ['Trứng', 'Cà chua', 'Thịt gà', 'Đậu phụ']
const symbols: Record<string, string> = {
  Trứng: '🥚',
  'Cà chua': '🍅',
  'Thịt gà': '🍗',
  'Đậu phụ': '🍽️',
  Tôm: '🍤',
  'Cà rốt': '🥕',
  Nấm: '🍄',
  Tỏi: '🧄',
  'Thịt lợn': '🥩',
  Cơm: '🍚',
}
function toss(button: HTMLElement, item: string) {
  const target = document.querySelector('.cover-photo')
  if (!target || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const a = button.getBoundingClientRect(),
    b = target.getBoundingClientRect()
  if (b.width === 0 || b.bottom < 0) return
  const x = a.left + a.width / 2,
    y = a.top + a.height / 2
  const dx = b.left + b.width / 2 - x,
    dy = b.top + b.height / 2 - y
  const token = document.createElement('span')
  token.textContent = symbols[item] || '🌿'
  token.setAttribute('aria-hidden', 'true')
  Object.assign(token.style, {
    position: 'fixed',
    pointerEvents: 'none',
    left: x - 16 + 'px',
    top: y - 16 + 'px',
    fontSize: '30px',
    zIndex: '10',
  })
  document.body.append(token)
  const flight = token.animate(
    [
      { transform: 'scale(.5)' },
      {
        transform: 'translate(' + dx * 0.55 + 'px,' + (dy * 0.55 - 95) + 'px) rotate(55deg) scale(1.2)',
        offset: 0.55,
      },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(125deg) scale(.2)', opacity: 0 },
    ],
    { duration: 550, easing: 'ease-in-out' },
  )
  flight.onfinish = () => token.remove()
}

export default function SearchBox({ ingredients, selected, change, reveal }: Props) {
  const [query, type] = useState('')
  const [open, expand] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const matches = matcher(query)
  const choices = ingredients.filter((i) =>
    matches(i + " " + (aliases[i] || "")),
  )
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!container.current?.contains(e.target as Node)) expand(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [])
  const shortcuts = [
    ...selected,
    ...quick
      .filter((i) => ingredients.includes(i) && !selected.includes(i))
      .slice(0, Math.max(0, 4 - selected.length)),
  ]
  function toggle(item: string, button: HTMLElement) {
    const picked = selected.includes(item)
    if (!picked) toss(button, item)
    change(picked ? selected.filter((i) => i !== item) : [...selected, item])
    type('')
  }
  function submit() {
    if (query.trim()) {
      const found = choices[0]
      if (!found) {
        input.current?.focus()
        expand(true)
        return
      }
      if (!selected.includes(found)) change([...selected, found])
      type('')
    } else if (!selected.length) {
      expand(true)
      input.current?.focus()
      return
    }
    expand(false)
    reveal()
  }
  return (
    <div
      className="finder"
      ref={container}
      onKeyDown={(e) => {
        if (e.key === 'Escape') expand(false)
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) expand(false)
      }}
    >
      <form
        className="searchbar"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <Search size={22} />
        <input
          ref={input}
          type="search"
          placeholder="Bạn đang có nguyên liệu gì?"
          aria-label="Tìm nguyên liệu"
          aria-expanded={open}
          aria-controls="suggestions"
          autoComplete="off"
          value={query}
          onFocus={() => expand(true)}
          onClick={() => expand(true)}
          onChange={(e) => {
            type(e.target.value)
            expand(true)
          }}
        />
        <button className="go">
          Tìm món <ArrowRight size={18} />
        </button>
      </form>
      {open && (
        <div className="picker" id="suggestions">
          <div className="row">
            <b>Chọn nguyên liệu</b>
            <button type="button" aria-label="Đóng" onClick={() => expand(false)}>
              <X size={19} />
            </button>
          </div>
          <div className="pills">
            {choices.map((item) => (
              <button
                key={item}
                aria-pressed={selected.includes(item)}
                onClick={(e) => toggle(item, e.currentTarget)}
              >
                {selected.includes(item) ? <Check size={14} /> : <Plus size={14} />}
                {item}
              </button>
            ))}
            {!choices.length && <p>Chưa có nguyên liệu này. Thử tên khác nhé.</p>}
          </div>
          <div className="row">
            <button
              onClick={() => {
                change([])
                type('')
              }}
            >
              Bỏ chọn hết
            </button>
            <button
              className="go"
              onClick={() => {
                type('')
                expand(false)
                reveal()
              }}
            >
              Xem kết quả <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
      <div className="pills quick">
        {shortcuts.map((i) => (
          <button
            key={i}
            aria-pressed={selected.includes(i)}
            onClick={(e) => toggle(i, e.currentTarget)}
          >
            {selected.includes(i) ? <X size={14} /> : <Plus size={14} />}
            {i}
          </button>
        ))}
        <button
          aria-label="Tất cả nguyên liệu"
          onClick={() => {
            type('')
            expand(true)
            input.current?.focus()
          }}
        >
          {selected.length ? '+ Thêm' : '•••'}
        </button>
      </div>
    </div>
  )
}
