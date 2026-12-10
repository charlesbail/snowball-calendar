import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import {
  MAX_PROGRESS,
  progress,
  release,
  rollSettings,
  rubberBand,
  snapTo,
  stopSnap,
  unRubberBand,
} from '../state/roll'

/**
 * Vertical drag (touch or mouse) and wheel/trackpad roll the sphere.
 * Horizontal movement is ignored on purpose: forward/backward only.
 * Keyboard: each Arrow Down / Arrow Up press jumps one day forward / back (same direction as the
 * wheel: down = next when swipeUpIsNext). Presses during the spring add up from its target.
 */
export function useRollInput(enabled = true) {
  const el = useThree((s) => s.gl.domElement)

  useEffect(() => {
    if (!enabled) return

    let dragging = false
    let pointerId = -1
    let startY = 0
    let startRaw = 0

    const daysPerPx = () => {
      const h = el.clientHeight || window.innerHeight
      const dir = rollSettings.swipeUpIsNext ? 1 : -1
      return (rollSettings.sensitivity / h) * dir
    }

    const onDown = (e: PointerEvent) => {
      if (dragging) return
      dragging = true
      pointerId = e.pointerId
      startY = e.clientY
      stopSnap()
      startRaw = unRubberBand(progress.get())
      el.setPointerCapture?.(e.pointerId)
    }

    const onMove = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointerId) return
      // Finger up (negative dy) -> forward when swipeUpIsNext.
      const dy = e.clientY - startY
      progress.set(rubberBand(startRaw - dy * daysPerPx()))
    }

    const onUp = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointerId) return
      dragging = false
      el.releasePointerCapture?.(e.pointerId)
      release()
    }

    let wheelTimer = 0
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      stopSnap()
      const dir = rollSettings.swipeUpIsNext ? 1 : -1
      const raw = unRubberBand(progress.get()) + (e.deltaY / 100) * rollSettings.wheelSpeed * dir
      progress.set(rubberBand(raw))
      window.clearTimeout(wheelTimer)
      wheelTimer = window.setTimeout(release, 120)
    }

    // Target of the last arrow-key jump, so quick presses stack (3 presses = 3 days) instead of
    // rounding from wherever the spring is.
    let keyTarget: number | null = null
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      // Leave the arrows to the debug panel's fields.
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      e.preventDefault()
      if (dragging) return
      const down = e.key === 'ArrowDown' ? 1 : -1
      const step = down * (rollSettings.swipeUpIsNext ? 1 : -1)
      const base = keyTarget !== null && progress.isAnimating() ? keyTarget : Math.round(progress.get())
      keyTarget = Math.min(MAX_PROGRESS, Math.max(0, base + step))
      snapTo(keyTarget)
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('wheel', onWheel)
      window.clearTimeout(wheelTimer)
    }
  }, [el, enabled])
}
