import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export default function Panel({
  title,
  eyebrow,
  kind,
  close,
  children,
  locked = false,
}: {
  title: string
  eyebrow: string
  kind: string
  close: () => void
  children: ReactNode
  locked?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      className={'workspace ' + kind}
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        if (!locked) close()
      }}
    >
      <header className="row panel-head">
        <div>
          <span className="kicker">{eyebrow}</span>
          <h2>{title}</h2>
        </div>
        <button disabled={locked} aria-label={'Đóng ' + title} onClick={close}>
          <X size={20} />
        </button>
      </header>
      {children}
    </dialog>
  )
}
