import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import {
  progress,
  release,
  rollSettings,
  rubberBand,
  stopSnap,
  unRubberBand,
} from '../state/roll'

/**
 * Vertical drag (touch or mouse) and wheel/trackpad roll the sphere.
 * Horizontal movement is ignored on purpose: forward/backward only.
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

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('wheel', onWheel)
      window.clearTimeout(wheelTimer)
    }
  }, [el, enabled])
}
