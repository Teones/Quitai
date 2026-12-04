import { useEffect, useState, type PointerEvent } from 'react'
import styles from './UndoToast.module.css'

const VISIBLE_MS = 5000
const SWIPE_DISTANCE = 80

interface Props {
  text: string
  onUndo: () => void
  onDismiss: () => void
}

/** Aviso com "Desfazer": some em 5 s ou deslizando para o lado. */
export function UndoToast({ text, onUndo, onDismiss }: Props) {
  const [start, setStart] = useState<number | null>(null)
  const [offset, setOffset] = useState(0)
  const dragging = start !== null

  useEffect(() => {
    if (dragging) return
    const timer = setTimeout(onDismiss, VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [dragging, onDismiss])

  function move(event: PointerEvent<HTMLDivElement>) {
    if (start === null) return
    const distance = event.clientX - start
    if (Math.abs(distance) <= 6) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setOffset(distance)
  }

  function end() {
    if (Math.abs(offset) > SWIPE_DISTANCE) onDismiss()
    setStart(null)
    setOffset(0)
  }

  return (
    <div
      role="status"
      className={styles.aviso}
      style={{ transform: `translateX(${offset}px)`, opacity: Math.max(0.2, 1 - Math.abs(offset) / 250) }}
      onPointerDown={(e) => setStart(e.clientX)}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={end}
    >
      <span>{text}</span>
      <button type="button" onClick={onUndo}>
        Desfazer
      </button>
    </div>
  )
}
