import { useEffect, useState, useMemo } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Users,
  X,
} from 'lucide-react'
import type { Dish } from '../catalog'
import Kitchen from './Kitchen'
import { BoardAction, BowlAction } from './Prep'
import { Stove } from './Stove'
import { getStory, shot, type Shot } from './storyboard'
import './motion.css'
import './guide.css'

type GuideProps = {
  finish?: () => void
  draft?: boolean
  dish: Pick<Dish, 'name' | 'steps' | 'time'>
  people: number
  steps: string[]
  index: number
  close: () => void
  move: (step: number) => void
}

function Illustration({ scene }: { scene: Shot }) {
  switch (scene.motion) {
    case 'chop':
    case 'mince':
    case 'grate':
    case 'peel':
    case 'dry':
    case 'clean':
      return <BoardAction shot={scene} />
    case 'whisk':
    case 'crack':
    case 'wash':
    case 'fluff':
      return <BowlAction shot={scene} />
    default:
      return <Stove shot={scene} />
  }
}

type PlayerProps = { scenes: Shot[]; paused: boolean; toggle: () => void; done: boolean }

function Player({ scenes, paused, toggle, done }: PlayerProps) {
  const [part, setPart] = useState(0)
  const [take, restart] = useState(0)
  const current = scenes[part]
  function next() {
    setPart((i) => (i + 1) % scenes.length)
  }
  return (
    <div
      className={'film' + (paused ? ' paused' : '')}
      role="group"
      data-motion={current.motion}
      aria-label="Minh họa cách nấu"
    >
      <Kitchen happy={done}>
        <Illustration key={part + '-' + take} scene={current} />
      </Kitchen>
      <div className="film-progress" aria-hidden="true">
        {scenes.map((s, i) => (
          <span key={i} className={i < part ? 'seen' : ''}>
            {i === part && (
              <i
                key={take}
                onAnimationEnd={scenes.length > 1 ? next : undefined}
                className={scenes.length === 1 ? 'loop' : ''}
              />
            )}
          </span>
        ))}
      </div>
      <div className="transport">
        <button
          type="button"
          onClick={toggle}
          aria-label={paused ? 'Phát minh họa' : 'Tạm dừng minh họa'}
        >
          {paused ? (
            <Play size={17} fill="currentColor" />
          ) : (
            <Pause size={16} fill="currentColor" />
          )}
        </button>
        <span className="scene-label">{current.label}</span>
        {scenes.length > 1 && (
          <span className="scene-index" aria-label={`Cảnh ${part + 1} trong ${scenes.length}`}>
            {part + 1}/{scenes.length}
          </span>
        )}
        <button
          type="button"
          onClick={() => {
            setPart(0)
            restart((n) => n + 1)
            if (paused) toggle()
          }}
          title="Xem lại từ đầu bước"
          aria-label="Xem lại từ đầu bước"
        >
          <RotateCcw size={19} />
        </button>
        {scenes.length > 1 && (
          <button type="button" onClick={next} title="Cảnh tiếp theo" aria-label="Cảnh tiếp theo">
            <SkipForward size={19} />
          </button>
        )}
      </div>
    </div>
  )
}

export default function Guide({
  dish,
  people,
  steps,
  index,
  close,
  move,
  draft,
  finish,
}: GuideProps) {
  const [paused, pause] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    function sync() {
      pause(preference.matches)
    }
    preference.addEventListener('change', sync)
    return () => preference.removeEventListener('change', sync)
  }, [])
  const plan = useMemo(() => getStory(dish), [dish])
  const story = plan.rows
  const done = index === steps.length
  const final = plan.missed.some((g) => g.length) ? undefined : story.at(-1)?.at(-1)
  const scenes =
    done && final
      ? [
          shot(
            /^(Canh|Cháo)/.test(dish.name) ? 'serveSoup' : 'serve',
            'Món ăn đã sẵn sàng',
            ...final.food,
            ...(final.motion.startsWith('herbs') ? ['onion' as const] : []),
          ),
        ]
      : story[index]
  return (
    <div className="guide">
      <div className="guide-head">
        <div>
          <h2 id="dish-title">{dish.name}</h2>
          <div className="guide-meta">
            {draft ? (
              'Bản xem thử'
            ) : (
              <>
                <Clock3 size={15} />
                {dish.time} phút <i />
                <Users size={16} />
                {people} người
              </>
            )}
          </div>
        </div>
        <button type="button" onClick={close} aria-label="Đóng công thức">
          <X size={21} />
        </button>
      </div>
      {scenes?.length ? (
        <Player
          key={index}
          scenes={scenes}
          done={done}
          paused={paused}
          toggle={() => pause((v) => !v)}
        />
      ) : null}
      {!done && !!plan.missed[index]?.length && (
        <div className="guide-gap">
          {scenes?.length ? 'Chỉ minh họa một phần bước này.' : 'Chưa có minh họa cho bước này.'}{' '}
          Hãy đọc hướng dẫn bên dưới.
        </div>
      )}
      <div className="step-info" aria-live="polite" aria-atomic="true">
        <div className="step-line">
          <span>
            {done ? (
              <>
                <Check size={16} /> Đã hoàn thành
              </>
            ) : (
              `Bước ${index + 1} / ${steps.length}`
            )}
          </span>
          <div className="step-track" aria-hidden="true">
            {steps.map((_, i) => (
              <i key={i} className={i <= index ? 'active' : ''} />
            ))}
          </div>
        </div>
        {done ? <h3>Chúc bạn ngon miệng!</h3> : <p key={index}>{steps[index]}</p>}
      </div>
      <div className="guide-nav">
        <button type="button" onClick={() => move(index - 1)} aria-label="Quay lại bước trước">
          <ArrowLeft size={18} />
          {index === 0 ? (draft ? 'Chỉnh sửa' : 'Công thức') : 'Quay lại'}
        </button>
        <button
          type="button"
          className="action"
          onClick={() => (done ? (finish ?? close)() : move(index + 1))}
        >
          {done
            ? draft
              ? 'Chỉnh sửa'
              : finish
                ? 'Kiểm tra kho'
                : 'Về danh sách'
            : index === steps.length - 1
              ? 'Hoàn thành'
              : 'Bước tiếp theo'}
          {index === steps.length - 1 ? <Check size={19} /> : <ArrowRight size={18} />}
        </button>
      </div>
    </div>
  )
}
