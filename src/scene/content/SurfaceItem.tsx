import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Quaternion, Vector3, type Group, type Mesh } from 'three'
import { progress, rollSettings } from '../../state/roll'
import { speed, speedSettings } from '../../state/speed'
import { useSnowballMaterial, useSnowballRadius } from '../Snowball'
import { moundGeometry } from './moundGeometry'

/**
 * Angle from the top (degrees) where an item starts sinking, and where it is gone.
 * The front (yesterday, hanging under the ball as a ghost) and the back (tomorrow)
 * sink apart: the back goes much sooner, so tomorrow never shows under the ball
 * next to yesterday.
 */
export const sinkSettings = {
  start: 150,
  end: 180,
  backStart: 90,
  backEnd: 140,
  /** How far it sinks below the surface (world units) when gone. */
  depth: 0.55,
  /** Snow mound that rises around an item while it sinks, hiding the cut into the ball. */
  mound: false,
  /** Mound radius as a multiple of the item's footprint radius. */
  moundWidth: 1.7,
  /** Mound height as a fraction of what's left of the item (its height × its current scale). */
  moundHeight: 0.5,
  /** Sink progress (0..1) where the mound reaches full height, and where it starts to flatten. */
  moundRise: 0.3,
  moundFall: 0.8,
}

if (import.meta.env.DEV) (window as unknown as { __sink: typeof sinkSettings }).__sink = sinkSettings

const X = new Vector3(1, 0, 0)
const Y = new Vector3(0, 1, 0)
const Z = new Vector3(0, 0, 1)

/**
 * Stands its children on the snowball surface at (along, side) angles from the day's top point,
 * and sinks them into the snow as they roll away from the top. Each item sinks on its own,
 * so the props at the front of a day go before the ones at the back.
 */
export function SurfaceItem({
  day,
  along = 0,
  side = 0,
  yaw = 0,
  footprint = 0.3,
  height = 0.4,
  isGift = false,
  children,
}: {
  day: number
  along?: number
  side?: number
  yaw?: number
  /** Radius of the item's base on the snow (world units), for the mound. */
  footprint?: number
  /** Item height (world units), so the mound never buries it. */
  height?: number
  /** The gift leans by speedSettings.giftLeanMax; the props by a fraction of it, varied per prop. */
  isGift?: boolean
  children: ReactNode
}) {
  const radius = useSnowballRadius()
  const snowMaterial = useSnowballMaterial()
  const sinker = useRef<Group>(null)
  const leaner = useRef<Group>(null)
  // Lean spring state (radians, radians/s). Each prop gets a slightly different lean (jitter,
  // ±15 %) and rhythm (timing, -1..1, scaled by speedSettings.leanTiming); the gift gets neither.
  const leanState = useRef({
    angle: 0,
    vel: 0,
    jitter: isGift ? 1 : 0.85 + 0.3 * Math.abs(Math.sin(along * 91.7 + side * 47.3)),
    timing: isGift ? 0 : 2 * Math.abs(Math.sin(along * 37.1 + side * 73.9 + 0.5)) - 1,
  })
  const mound = useRef<Mesh>(null)
  const geometry = useMemo(() => moundGeometry(radius, footprint * sinkSettings.moundWidth), [radius, footprint])

  // Yaw is applied inside the lean, so every item leans along the roll whatever its facing.
  const { position, quaternion, yawQuaternion } = useMemo(() => {
    const q = new Quaternion()
      .setFromAxisAngle(X, along)
      .multiply(new Quaternion().setFromAxisAngle(Z, -side))
    const pos = new Vector3(0, radius - 0.008, 0).applyQuaternion(q)
    return { position: pos, quaternion: q, yawQuaternion: new Quaternion().setFromAxisAngle(Y, yaw) }
  }, [along, side, yaw, radius])

  useFrame((_, delta) => {
    const g = sinker.current
    if (!g) return

    // Scroll-speed lean: the ball's top moves towards the camera when going to later days,
    // so items lean back (away from it), like inertia, then wobble back upright.
    const l = leaner.current
    if (l) {
      const st = leanState.current
      const k = speedSettings
      const target = -Math.sign(speed.v) * speed.norm * MathUtils.degToRad(k.giftLeanMax) * (isGift ? 1 : k.propLean) * st.jitter
      const dt = Math.min(delta, 1 / 30)
      // Timing: a stiffer or softer spring rocks faster or slower; damping follows its square root,
      // so every prop settles the same way, just out of step.
      const t = Math.max(1 + k.leanTiming * st.timing, 0.1)
      st.vel += (k.leanStiffness * t * (target - st.angle) - k.leanDamping * Math.sqrt(t) * st.vel) * dt
      st.angle += st.vel * dt
      l.rotation.x = st.angle
    }

    // Signed angle from the top: > 0 on the front (earlier days), < 0 on the back (later days).
    const fromTop = (progress.get() - day) * rollSettings.dayAngle + rollSettings.offset + MathUtils.radToDeg(along)
    const t =
      fromTop >= 0
        ? MathUtils.smoothstep(fromTop, sinkSettings.start, sinkSettings.end)
        : MathUtils.smoothstep(-fromTop, sinkSettings.backStart, sinkSettings.backEnd)
    const s = 1 - t
    g.visible = s > 0.001
    g.scale.setScalar(Math.max(s, 0.0001))
    g.position.y = -t * sinkSettings.depth

    const m = mound.current
    if (m) {
      const k = sinkSettings
      // The mound narrows with the item and is at most a fraction of what's left of it,
      // so it frames the item's base instead of swallowing it, then flattens away.
      const w = 0.35 + 0.65 * s
      const h = k.mound
        ? height * s * k.moundHeight * MathUtils.smoothstep(t, 0, k.moundRise) * (1 - MathUtils.smoothstep(t, k.moundFall, 1))
        : 0
      m.scale.set(w, 1, w)
      m.visible = h > 0.002
      if (m.visible) m.geometry = moundGeometry(radius, footprint * k.moundWidth) // cached; follows the width slider
      if (m.morphTargetInfluences) m.morphTargetInfluences[0] = h
    }
  })

  return (
    <group position={position} quaternion={quaternion}>
      <group ref={sinker}>
        <group ref={leaner}>
          <group quaternion={yawQuaternion}>{children}</group>
        </group>
      </group>
      {snowMaterial && (
        <mesh
          ref={mound}
          geometry={geometry}
          material={snowMaterial}
          morphTargetInfluences={[0]}
          visible={false}
          castShadow
          receiveShadow
        />
      )}
    </group>
  )
}
