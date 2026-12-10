import { progress } from './roll'

/**
 * Scroll-speed feedback: one smoothed roll velocity, shared by everything that reacts to speed
 * (props and gift lean, day number stretch and blur, powder trail). Updated once per frame by
 * `updateSpeed`, before the rest of the scene reads it.
 */

export const speedSettings = {
  /** Roll speed (days per second) that gives the full effect. */
  fullSpeed: 6,
  /** How fast the smoothed speed follows the real one (1/s). Lower = softer. */
  smoothing: 12,
  /** Largest lean of the props (degrees). */
  leanMax: 22,
  /** Gift lean as a fraction of the props' lean. */
  giftLean: 0.45,
  /** Lean spring: stiffness and damping (low damping = more wobble when the ball stops). */
  leanStiffness: 120,
  leanDamping: 9,
  /** Extra height of the day number at full speed (0.6 = 60 % taller), grown from its leading edge. */
  stretch: 0.6,
  /** Length of the blur trail behind the day number at full speed, in digit heights. */
  blur: 0.3,
}

export const speed = {
  /** Smoothed signed velocity in days per second (>0 = towards later days). */
  v: 0,
  /** |v| / fullSpeed, clamped to 0..1. */
  norm: 0,
}

let last = progress.get()

/**
 * Velocity from the change of progress since the last frame. (Motion's getVelocity() drops to 0
 * when the last update is older than 30 ms, so a slow or dropped frame would make the effects flicker.)
 */
export function updateSpeed(dt: number) {
  const p = progress.get()
  const raw = dt > 0 ? (p - last) / dt : 0
  last = p
  const k = 1 - Math.exp(-Math.min(dt, 0.1) * speedSettings.smoothing)
  speed.v += ((Number.isFinite(raw) ? raw : 0) - speed.v) * k
  if (Math.abs(speed.v) < 1e-4) speed.v = 0
  speed.norm = Math.min(1, Math.abs(speed.v) / Math.max(speedSettings.fullSpeed, 0.01))
}

if (import.meta.env.DEV) (window as unknown as { __speed: unknown }).__speed = { speed, speedSettings }
