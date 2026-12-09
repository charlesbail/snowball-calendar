import { animate, motionValue, type AnimationPlaybackControls } from 'motion'

/**
 * Shared roll state, readable from the 3D scene and the HTML overlay.
 *
 * `progress` is measured in days: 0 = day 1, 23 = day 24. Fractions are in-between
 * positions while dragging or springing. It's a Motion value, so it carries velocity
 * and any new animation automatically stops the previous one.
 */

export const DAY_COUNT = 24
export const MAX_PROGRESS = DAY_COUNT - 1

export const progress = motionValue(0)

/** Tunables, written by the debug panel (RollControls) and read by the input code. */
export const rollSettings = {
  /** Degrees of sphere rotation between two days. */
  dayAngle: 90,
  /** Extra rotation of the whole ball (degrees): >0 tips the current day towards the camera. */
  offset: 0,
  /** Days travelled when dragging the full screen height. */
  sensitivity: 1.4,
  /** true: swipe up = next day (like scrolling a feed). */
  swipeUpIsNext: true,
  /** Seconds of velocity projected forward when you let go (fling distance). */
  momentum: 0.22,
  /** Most days a single fling can travel. */
  maxSkip: 3,
  stiffness: 170,
  damping: 24,
  /** How much the sphere resists going past day 1 or day 24 (0 = wall, 1 = free). */
  rubber: 0.3,
  /** Wheel/trackpad: days per 100 px of wheel delta. */
  wheelSpeed: 0.35,
}

export const currentDay = () => Math.round(progress.get())

let snapAnim: AnimationPlaybackControls | null = null

/** Spring to a whole day, keeping the current velocity so the motion stays continuous. */
export function snapTo(day: number, velocity = progress.getVelocity()) {
  const target = Math.min(MAX_PROGRESS, Math.max(0, Math.round(day)))
  snapAnim = animate(progress, target, {
    type: 'spring',
    stiffness: rollSettings.stiffness,
    damping: rollSettings.damping,
    velocity,
    restDelta: 0.0005,
  })
  return snapAnim
}

/** On release: project the fling with momentum, then snap to the nearest day. */
export function release() {
  const v = progress.getVelocity()
  const p = progress.get()
  const fling = Math.max(-rollSettings.maxSkip, Math.min(rollSettings.maxSkip, v * rollSettings.momentum))
  snapTo(p + fling, v)
}

export function stopSnap() {
  snapAnim?.stop()
  progress.stop()
}

// Dev helper: inspect or drive the roll from the browser console (window.__roll).
if (import.meta.env.DEV) {
  ;(window as unknown as { __roll: unknown }).__roll = { progress, snapTo, rollSettings }
}

/** Soft limits past the first and last day. */
export function rubberBand(raw: number) {
  const r = rollSettings.rubber
  if (raw < 0) return raw * r
  if (raw > MAX_PROGRESS) return MAX_PROGRESS + (raw - MAX_PROGRESS) * r
  return raw
}

/** Inverse of rubberBand, so a new drag starts from where the sphere visually is. */
export function unRubberBand(p: number) {
  const r = rollSettings.rubber || 1
  if (p < 0) return p / r
  if (p > MAX_PROGRESS) return MAX_PROGRESS + (p - MAX_PROGRESS) / r
  return p
}
