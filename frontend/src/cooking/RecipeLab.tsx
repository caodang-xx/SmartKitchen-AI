import { useMemo, useRef, useState } from 'react'
import { Clapperboard, Play, X } from 'lucide-react'
import { compileRecipe } from './compiler'
import Guide from './Guide'
import './lab.css'

const example = `Thái thịt bò thành lát mỏng.
Cắt hành tây và băm tỏi.
Phi thơm tỏi, cho thịt bò vào xào.
Thêm hành tây rồi đảo đều.
Nêm vừa ăn. Bày ra đĩa.`

export default function RecipeLab() {
  const modal = useRef<HTMLDialogElement>(null)
  const [text, edit] = useState(example)
  const [index, setIndex] = useState(-1)
  const plan = useMemo(() => compileRecipe(text), [text])
  const draft = useMemo(() => ({ name: 'Công thức của bạn', steps: text, time: 0 }), [text])
  const count = plan.rows.reduce((n, row) => n + row.length, 0)
  const close = () => modal.current?.close()
  function move(i: number) {
    setIndex(i)
    modal.current?.scrollTo(0, 0)
  }
  return (
    <section className="wrap lab">
      <button
        className="lab-open"
        onClick={() => {
          move(-1)
          modal.current?.showModal()
        }}
      >
        <Clapperboard size={20} />
        Tạo hoạt hình từ công thức
      </button>
      <dialog
        ref={modal}
        aria-label="Tạo hoạt hình từ công thức"
        className={index < 0 ? 'editor' : 'guided'}
      >
        {index < 0 ? (
          <div className="cook-inner">
            <div className="row">
              <h2>Thử công thức mới</h2>
              <button aria-label="Đóng" onClick={close}>
                <X size={20} />
              </button>
            </div>
            <p>Nhập cách nấu bằng tiếng Việt. Dùng dấu chấm hoặc xuống dòng để tách bước.</p>
            <textarea
              aria-label="Cách nấu"
              maxLength={5000}
              rows={6}
              value={text}
              onChange={(e) => edit(e.target.value)}
            />
            <div className="row">
              <b aria-live="polite">
                {plan.steps.length} bước · {count} cảnh
              </b>
              <button onClick={() => edit(text ? '' : example)}>
                {text ? 'Xóa nội dung' : 'Dùng ví dụ'}
              </button>
            </div>
            <ol>
              {plan.rows.map((row, i) => (
                <li key={i}>
                  <span>{i + 1}</span>
                  <div>
                    {row.map((s) => s.label).join(' → ')}
                    {!!plan.missed[i].length && (
                      <strong>
                        Chưa nhận diện được {row.length ? 'một phần thao tác' : 'bước này'}
                      </strong>
                    )}
                  </div>
                </li>
              ))}
            </ol>
            <button className="action" disabled={!count} onClick={() => move(0)}>
              <Play size={18} />
              Xem hoạt hình
            </button>
            <small>Bản thử chỉ chạy trong trình duyệt. Tải lại trang sẽ xóa nội dung bạn nhập.</small>
          </div>
        ) : (
          <Guide
            draft
            dish={draft}
            steps={plan.steps}
            people={0}
            index={index}
            move={move}
            close={() => (index === plan.steps.length ? move(-1) : close())}
          />
        )}
      </dialog>
    </section>
  )
}
