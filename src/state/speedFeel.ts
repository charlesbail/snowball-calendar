import { progress } from './roll'
import { speed } from './speed'

/**
 * Speed feel: one "how much is the scene rushing" value for the snow streaks, the camera
 * pull back and the edge blur / colour fringe, so the user sees the whole scene react to the roll.
 *
 * The drive is a floor for simply being between two days (same "fast rise, hold" envelope as the
 * day number's roll stretch) plus the scroll speed (`speed.norm`) on top, capped at 1. So even a
 * slow day-to-day drag gives a visible reaction, and every bit of extra speed shows (a calm swipe
 * is clearly less than a quick one) until skipping days gives the full effect.
 *
 * Two outputs:
 * - `drive`: follows the drive directly (streaks, blur, fringe: they should vanish at rest).
 * - `camera`: the same drive through a spring, so the camera overshoots a little when the ball stops.
 */

export const speedFeelSettings = {
  /** Master amount for every speed-feel effect (0 = off, 1 = default, 2 = double). */
  amount: 1,
  streaks: true,
  camera: true,
  edgeBlur: true,
  fringe: true,
}

/** Fixed tuning (the panel only has the master amount and the switches). */
export const speedFeelTuning = {
  /** Floor: share of the full effect while rolling between two days, at any speed (speed adds on top). */
  slowShare: 0.25,
  /** Envelope between two days: fully on after this share of the way, off over the last share. */
  rise: 0.2,
  fall: 0.2,
  /** Camera spring (low damping = small overshoot when the ball stops). */
  stiffness: 90,
  damping: 11,
  /** At full drive and amount 1: streak length (× flake size). Panel: Look → speed feel → streak length. */
  streakLength: 6,
  /** Camera distance and field of view growth (0.08 = 8 % further / wider; together ≈ 13 % smaller ball). */
  pullBack: 0.08,
  widen: 0.06,
  /** Edge blur length (share of the screen height) and colour fringe offset (share of the screen). */
  blur: 0.035,
  fringe: 0.006,
}

export const speedFeel = {
  /** 0..1, no spring. */
  drive: 0,
  /** Sprung copy of drive (can overshoot a little, both ways). */
  camera: 0,
  cameraVel: 0,
}

const smooth = (edge: number, x: number) => {
  const t = Math.min(1, Math.max(0, x / Math.max(edge, 1e-4)))
  return t * t * (3 - 2 * t)
}

/** Call once per frame, after updateSpeed. */
export function updateSpeedFeel(dt: number) {
  const t = speedFeelTuning
  const p = progress.get()
  const f = p - Math.floor(p)
  const between = smooth(t.rise, f) * smooth(t.fall, 1 - f)
  const drive = Math.min(1, t.slowShare * between + speed.norm)
  speedFeel.drive = drive

  // Semi-implicit spring, in small steps so a long frame can't blow it up.
  let left = Math.min(dt, 0.1)
  while (left > 0) {
    const h = Math.min(left, 1 / 120)
    const a = t.stiffness * (drive - speedFeel.camera) - t.damping * speedFeel.cameraVel
    speedFeel.cameraVel += a * h
    speedFeel.camera += speedFeel.cameraVel * h
    left -= h
  }
}

if (import.meta.env.DEV) {
  ;(window as unknown as { __speedFeel: unknown }).__speedFeel = { speedFeel, speedFeelSettings, speedFeelTuning }
}
