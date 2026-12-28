import { additions } from './deepScan'
import { splitScan } from './scanReview'
import {classNames, type Hit, type Version} from './browserAI'
import { localAI, detectLocal } from './browserAI'
import { useEffect, useRef, useState } from 'react'
import {
  Camera as Lens,
  ImagePlus,
  Plus,
  ScanLine,
  Trash2,
  Check,
  Pencil,
  RotateCcw,
  LoaderCircle,
} from 'lucide-react'
import { api, message, requestId, todayVN, type Lot } from './api'
import Panel from './Panel'
import { aliases, normalize } from './catalog'
import { unit } from './planner'

const offline = location.protocol === 'file:' || !!window.kitchenImages
type Suggestion = { name: string; top_confidence: number; unit_hint: string | null; boxes?: Hit[] }
type Entry = Lot & { key: string; confidence?: number; boxes?: Hit[] }
function entry(name = '', hint?: string | null, confidence?: number): Entry {
  return { name, unit: hint || unit(name), amount: 0, expiry: null, key: requestId(), confidence }
}
async function compress(source: CanvasImageSource, w: number, h: number) {
  if (!w || !h) throw Error('Chưa lấy được hình ảnh.')
  const ratio = Math.min(1, 1600 / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * ratio))
  canvas.height = Math.max(1, Math.round(h * ratio))
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(Error('Không thể chuyển đổi ảnh.'))),
      'image/jpeg',
      0.9,
    ),
  )
}
export default function Camera({
  account,
  login,
  close,
  saved,
  ingredients,
}: {
  account: string
  login: () => void
  close: () => void
  saved: (lots: Lot[]) => void
  ingredients: string[]
}) {
  const [version,setVersion]=useState<Version>('v3')
  const names_by_id=classNames(version)
  const [size,setSize]=useState([1,1])
  const [blob, setBlob] = useState<Blob>()
  const [url, setUrl] = useState('')
  const [review, setReview] = useState<Entry[]>([])
  const [rows, setRows] = useState<Entry[]>([])
  const [error, warn] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState('')
  const [live, setLive] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [request] = useState(requestId)
  const input = useRef<HTMLInputElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const lifetime = useRef(new AbortController())
  const generation = useRef(0)
  const field = useRef<HTMLFormElement>(null)
  function stop() {
    generation.current++
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    setLive(false)
    setWaiting(false)
  }
  useEffect(() => {
    const cancel = lifetime.current
    function hide() {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      cancel.abort()
      stop()
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  useEffect(() => {
    if (!blob) {
      setUrl('')
      return
    }
    const temp = URL.createObjectURL(blob)
    setUrl(temp)
    return () => URL.revokeObjectURL(temp)
  }, [blob])
  async function start() {
    stop()
    warn('')
    setWaiting(true)
    const id = generation.current
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Error()
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1600 } },
        audio: false,
      })
      if (id !== generation.current) {
        media.getTracks().forEach((t) => t.stop())
        return
      }
      stream.current = media
      video.current!.srcObject = media
      setWaiting(false)
      setLive(true)
      await video.current!.play()
    } catch {
      if (id === generation.current) {
        stop()
        warn('Không mở được camera. Hãy kiểm tra quyền truy cập, dùng HTTPS hoặc chọn ảnh từ máy.')
      }
    }
  }
  async function select(file: File) {
    stop()
    warn('')
    setBusy('Đang chuẩn bị ảnh…')
    try {
      if (
        file.size > 24 * 1024 * 1024 ||
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
      )
        throw Error()
      const img = await createImageBitmap(file, { imageOrientation: 'from-image' })
      try {
        setBlob(await compress(img, img.width, img.height))
      } finally {
        img.close()
      }
    } catch {
      warn('Hãy chọn ảnh JPG, PNG hoặc WebP đọc được, tối đa 24 MB.')
    } finally {
      setBusy('')
    }
  }
  async function shoot() {
    const el = video.current!
    try {
      setBlob(await compress(el, el.videoWidth, el.videoHeight))
      stop()
    } catch {
      warn('Camera chưa sẵn sàng. Hãy chụp lại.')
    }
  }
  function reset() {
    if (rows.length && !confirm('Bỏ danh sách đang chỉnh sửa để chọn ảnh khác?')) return
    stop()
    setReview([])
    setRows([])
    setBlob(undefined)
    warn('')
    setStatus('')
  }
  function edit(entries: Entry[]) {
    setRows(entries)
    if (rows.length)
      requestAnimationFrame(() =>
        field.current
          ?.querySelectorAll('.ingredient-line')
          [entries.length - 1]?.scrollIntoView({ block: 'nearest' }),
      )
  }
  async function deepScan() {
    if (!blob || busy) return
    setStatus('')
    warn('')
    setBusy('Đang mở bộ quét chuyên sâu…')
    try {
      const signal = AbortSignal.any([lifetime.current.signal, AbortSignal.timeout(180000)])
      const result = await detectLocal('deep', blob, signal, setBusy)
      signal.throwIfAborted()
      const more = additions(result.suggestions, [...rows,...review].map(r=>r.name), canonical)
      setReview(prev=>[...prev,...more.map(s=>({
        ...entry(s.name,s.unit_hint,s.top_confidence), boxes:s.boxes.filter(b=>b.score>=.25)
      }))])
      setStatus(more.length ? 'Có thêm '+more.length+' gợi ý. Chọn nguyên liệu bạn thấy trong ảnh.' :
        'Chưa tìm thấy gợi ý mới. Bạn có thể dùng quét thường hoặc nhập tay.')
    } catch (e) {
      warn(message(e))
    } finally {
      setBusy('')
    }
  }
  async function analyze() {
    setStatus('')
    if (!blob) return
    if (!account && !localAI) {
      login()
      return
    }
    warn('')
    setBusy('Đang nhận diện nguyên liệu…')
    try {
      const result = localAI
        ? await detectLocal(
            version, blob,
            AbortSignal.any([lifetime.current.signal, AbortSignal.timeout(120000)]),
            setBusy,
          )
        : await api(
            'detections/photo',
            'POST',
            blob,
            AbortSignal.any([lifetime.current.signal, AbortSignal.timeout(60000)]),
          )
      const list: Suggestion[] = result.suggestions
      if (!list.length) {
        warn('Chưa nhận ra nguyên liệu. Thử chụp gần hơn hoặc nhập tay.')
        return
      }
      const groups = localAI ? splitScan(list) : { primary: list, review: [] }
      const toRow = (s: Suggestion, tentative: boolean): Entry => {
        const boxes = localAI && !tentative ? s.boxes?.filter(b => b.score >= .25) : s.boxes
        return { ...entry(s.name,s.unit_hint,s.top_confidence), boxes,
          amount: !tentative && s.name === 'Trứng' && boxes ? boxes.length : 0 }
      }
      setReview(groups.review.map(s => toRow(s, true)))
      edit(groups.primary.map(s => toRow(s, false)))
    } catch (e) {
      warn(e instanceof DOMException ? 'Quá thời gian chờ. Hãy thử lại hoặc nhập tay.' : message(e))
    } finally {
      setBusy('')
    }
  }
  function patch(key: string, values: Partial<Entry>) {
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...values } : row)))
  }
  function canonical(name: string) {
    const key = normalize(name)
    return (
      ingredients.find((i) => normalize(i) === key || (aliases[i] || '').split('|').some(alias=>normalize(alias) === key)) ||
      name.trim()
    )
  }
  async function submit() {
    if (!rows.length) return
    const items = rows.map((r) => ({
      name: canonical(r.name),
      amount: r.amount,
      unit: r.unit,
      expiry: r.expiry,
    }))
    if (items.some((i) => !i.name)) {
      warn('Điền tên cho từng nguyên liệu.')
      return
    }
    if (!account && (offline || localAI) && items.some(i=>!ingredients.includes(i.name) || i.unit!==unit(i.name))) {
      warn('Chọn nguyên liệu trong danh sách và dùng đơn vị g, riêng trứng dùng quả.')
      return
    }
    if (!account && !items.some((i) => ingredients.includes(i.name))) {
      warn('Hãy chọn tên nguyên liệu trong danh sách gợi ý của bếp.')
      return
    }
    setBusy('Đang lưu…')
    warn('')
    try {
      if (account) await api('inventory/import', 'POST', { items, request_id: request })
      setStatus(account ? 'Đã thêm vào tủ lạnh' : 'Đã cập nhật nguyên liệu')
      saved(account ? items : items.filter((i) => ingredients.includes(i.name)))
    } catch (e) {
      warn(message(e))
    } finally {
      setBusy('')
    }
  }
  const editing = rows.length > 0 || review.length > 0
  return (
    <Panel
      title={offline ? 'Chụp nguyên liệu' : 'Quét nguyên liệu'}
      eyebrow="Bếp nhà · Camera"
      kind="scanner"
      close={close}
      locked={busy === 'Đang lưu…'}
    >
      <div className="scan-body">
        {localAI && !editing && <fieldset disabled={!!busy} className="model-pick">
          <legend>Chọn bộ nhận diện</legend>
          {(['v3','v5a'] as const).map(id=><button key={id} type="button"
            aria-pressed={version===id} onClick={()=>{setVersion(id);warn('')}}>
            {id==='v3'?'V3 · 30 loại':'V5A · 39 loại'}
            <small>{id==='v3'?'Mặc định':'Thử nghiệm'}</small>
          </button>)}
        </fieldset>}
        <div
          className={
            'viewfinder ' +
            (blob || live ? 'has-image' : '') +
            (busy.startsWith('Đang nhận') ? ' scanning' : '')
          }
        >
          <video ref={video} muted playsInline hidden={!live} />
          {url && <img src={url} alt="Ảnh nguyên liệu vừa chọn"
            onLoad={e=>setSize([e.currentTarget.naturalWidth,e.currentTarget.naturalHeight])}/>}
          {url && editing && <svg className="scan-overlay" aria-hidden="true" viewBox={'0 0 '+size.join(' ')}>
            {rows.map((r,i)=>r.boxes?.map((b,j)=>{
              const x=b.x1*size[0], y=b.y1*size[1], scale=Math.max(...size)/26
              return <g key={r.key+'-'+j}>
                <rect x={x} y={y} width={(b.x2-b.x1)*size[0]} height={(b.y2-b.y1)*size[1]}
                  stroke="#bfff8e" fill="#bfff8e12" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
                <g transform={`translate(${Math.min(x,size[0]-scale*1.6)} ${Math.min(y,size[1]-scale*1.45)}) scale(${scale})`}>
                  <rect width="1.6" height="1.45" rx=".25" fill="#123f30"/>
                  <text x=".8" y="1.09" fontSize="1" fontWeight="bold" textAnchor="middle" fill="white">{i+1}</text>
                </g>
              </g>
            }))}
          </svg>}
          {!live && !blob && (
            <div className="lens-empty">
              <ScanLine size={46} strokeWidth={1.5} />
              <b>{waiting ? 'Đang chờ quyền camera…' : 'Đặt nguyên liệu trong khung'}</b>
              <span>Chụp từ trên xuống, đủ sáng và rõ nét</span>
            </div>
          )}
          <div className="corners" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
          {busy && (
            <div className="scan-wait" role="status">
              <LoaderCircle size={19} />
              {busy}
            </div>
          )}
        </div>
        <input
          hidden
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Chọn ảnh nguyên liệu"
          ref={input}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void select(file)
          }}
        />
        {!editing && (
          <div className="button-pair">
            {live || waiting ? (
              <>
                <button className="soft" onClick={stop}>
                  Hủy
                </button>
                <button className="solid" onClick={shoot} disabled={!live}>
                  <Lens />
                  Chụp ảnh
                </button>
              </>
            ) : blob ? (
              <>
                <button className="soft" onClick={reset} disabled={!!busy}>
                  <RotateCcw />
                  Chọn lại
                </button>
                <button
                  className="solid"
                  onClick={offline ? () => edit([entry()]) : analyze}
                  disabled={!!busy}
                >
                  <ScanLine />
                  {offline
                    ? 'Nhập theo ảnh'
                    : account || localAI
                      ? 'Nhận diện'
                      : 'Đăng nhập để quét'}
                </button>
              </>
            ) : (
              <>
                <button className="solid" onClick={start} disabled={!!busy}>
                  <Lens />
                  Mở camera
                </button>
                <button className="soft" disabled={!!busy} onClick={() => input.current?.click()}>
                  <ImagePlus />
                  Tải ảnh lên
                </button>
              </>
            )}
          </div>
        )}
        {localAI && import.meta.env.VITE_DEEP_SCAN === '1' && blob && !offline && (
          <div>
            <button type="button" className="soft full" onClick={deepScan} disabled={!!busy}>
              <ScanLine /> Quét chuyên sâu
            </button>
            <small>Thử tìm thêm bầu, củ cải, mướp đắng và khoai tây. Tải khoảng 80 MB lần đầu. Ảnh ở lại trên máy.</small>
          </div>
        )}
        {!editing && !live && (
          <small>
            {localAI
              ? 'AI chạy trên thiết bị. Ảnh không gửi lên máy chủ. Lần đầu cần tải khoảng 30 MB qua mạng.'
              : offline
                ? 'Bản ngoại tuyến giữ ảnh trên máy để bạn nhập tay. Nhận diện AI cần bản web có máy chủ.'
                : 'Ảnh chỉ được gửi đến máy chủ khi bạn bấm Nhận diện. Hãy kiểm tra kết quả trước khi lưu.'}
          </small>
        )}
        {localAI && !editing && <details className="fine"><summary>AI nhận được những loại nào? ({names_by_id.length})</summary>{names_by_id.join(', ')}</details>}
        {!editing && error && <p role="alert">{error}</p>}
        {status && <p role="status">{status}</p>}
        {!editing && !live && !waiting && !(offline && blob) && (
          <button
            className="manual"
            disabled={!!busy}
            onClick={() => {
              warn('')
              edit([entry()])
            }}
          >
            <Pencil size={16} />
            Nhập nguyên liệu bằng tay
          </button>
        )}
        {editing && (
          <form
            ref={field}
            onSubmit={(e) => {
              e.preventDefault()
              void submit()
            }}
          >
            <div className="row">
              <b>Kiểm tra {rows.length} nguyên liệu</b>
              <button type="button" disabled={!!busy} onClick={reset}>
                Làm lại
              </button>
            </div>
            <p className="fine">
               {localAI && rows.some(r=>r.boxes) && <strong>{version==='v3'?'V3':'V5A'} · Số trên ảnh ứng với dòng bên dưới. Kiểm tra số đếm, nhất là khi vật bị che. </strong>}
              Sửa tên, bỏ gợi ý sai và nhập lượng thực tế.{' '}
              {account || localAI || offline ? 'Hạn dùng có thể để trống.' : 'Bản khách chỉ dùng lượng cho lần tìm này.'}
            </p>
            <datalist id="scan-names">
              {ingredients.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
            <fieldset disabled={!!busy}>
              {review.length > 0 && (
                <section aria-label="Gợi ý cần xác nhận">
                  <strong>Bạn có thấy những nguyên liệu này?</strong>
                  <p className="fine">Chỉ chọn món có trong ảnh. Gợi ý chưa chọn sẽ không được lưu.</p>
                  <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
                    {review.map(candidate => (
                      <button key={candidate.key} type="button" className="soft"
                        disabled={rows.length >= 60 || rows.some(r => canonical(r.name) === canonical(candidate.name))}
                        onClick={() => {
                          setReview(prev => prev.filter(item => item.key !== candidate.key))
                          edit([...rows, candidate])
                        }}>
                        <Plus size={16} /> {candidate.name}
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={() => setReview([])}>Bỏ qua gợi ý</button>
                </section>
              )}
              {rows.map((r, i) => (
                <div className="ingredient-line" key={r.key}>
                  {r.boxes && <div className="box-count"><b>{i+1}</b> {r.boxes.length} khung nhận diện{r.name==='Trứng'?' · Kiểm tra số quả':' · Nhập khối lượng bên dưới'}</div>}
                  <div className="row">
                    <input
                      aria-label={'Nguyên liệu ' + (i + 1)}
                      required
                      maxLength={60}
                      placeholder="Tên nguyên liệu"
                      list="scan-names"
                      value={r.name}
                      onChange={(e) =>
                        patch(r.key, {
                          name: e.target.value,
                          amount: 0,
                          unit: unit(canonical(e.target.value)),
                          confidence: undefined,
                        })
                      }
                    />
                    {r.confidence !== undefined && (
                      <span
                        className={r.confidence < 0.5 ? 'score uncertain' : 'score'}
                        title="Độ tin cậy của dự đoán"
                      >
                        {Math.round(r.confidence * 100)}%
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label={'Bỏ dòng ' + (i + 1)}
                      onClick={() => setRows(rows.filter((a) => a.key !== r.key))}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                  {r.confidence !== undefined && r.confidence < 0.5 && (
                    <p className="double-check">Độ tin cậy thấp. Hãy kiểm tra lại tên.</p>
                  )}
                  {localAI && r.name && !ingredients.includes(canonical(r.name)) && (
                    <p className="double-check">
                      Chưa có công thức cho loại này. Hãy đổi hoặc xóa trước khi lưu.
                    </p>
                  )}
                  <div className="amount-row">
                    <label>
                      Số lượng
                      <input
                        required
                        type="number"
                        inputMode="numeric"
                        min="1"
                        max="1000000"
                        value={r.amount || ''}
                        placeholder="Nhập lượng"
                        onChange={(e) => patch(r.key, { amount: Number(e.target.value) })}
                      />
                    </label>
                    <label>
                      Đơn vị
                      <select
                        value={r.unit}
                        onChange={(e) => patch(r.key, { unit: e.target.value })}
                      >
                        {['g', 'quả', 'ml', 'bó', 'củ', 'hộp'].map((u) => (
                          <option key={u}>{u}</option>
                        ))}
                      </select>
                    </label>
                    {(account || localAI || offline) && (
                      <label>
                        Hạn dùng
                        <input
                          type="date"
                          min={todayVN()}
                          value={r.expiry || ''}
                          onChange={(e) => patch(r.key, { expiry: e.target.value || null })}
                        />
                      </label>
                    )}
                  </div>
                </div>
              ))}
              <button
                type="button"
                disabled={rows.length >= 60}
                onClick={() => edit([...rows, entry()])}
              >
                <Plus size={16} />
                Thêm dòng
              </button>
              {!offline && !localAI && !account && (
                <button type="button" onClick={login}>
                  Đăng nhập để lưu
                </button>
              )}
              {error && <p role="alert">{error}</p>}
              <button disabled={!rows.length} className="solid full">
                <Check />
                {account || localAI || offline ? 'Xác nhận thêm vào tủ' : 'Tìm món từ nguyên liệu'}
              </button>
            </fieldset>
          </form>
        )}
      </div>
    </Panel>
  )
}
