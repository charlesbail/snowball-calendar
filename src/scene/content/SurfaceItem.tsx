import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Quaternion, Vector3, type Group, type Mesh } from 'three'
import { progress, rollSettings } from '../../state/roll'
import { useSnowballMaterial, useSnowballRadius } from '../Snowball'
import { moundGeometry } from './moundGeometry'

/** Angle from the top (degrees) where an item starts sinking, and where it is gone. */
export const sinkSettings = {
  start: 20,
  end: 132,
  /** How far it sinks below the surface (world units) when gone. */
  depth: 0.55,
  /** Snow mound that rises around an item while it sinks, hiding the cut into the ball. */
  mound: true,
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
  children: ReactNode
}) {
  const radius = useSnowballRadius()
  const snowMaterial = useSnowballMaterial()
  const sinker = useRef<Group>(null)
  const mound = useRef<Mesh>(null)
  const geometry = useMemo(() => moundGeometry(radius, footprint * sinkSettings.moundWidth), [radius, footprint])

  const { position, quaternion } = useMemo(() => {
    const q = new Quaternion()
      .setFromAxisAngle(X, along)
      .multiply(new Quaternion().setFromAxisAngle(Z, -side))
    const pos = new Vector3(0, radius - 0.008, 0).applyQuaternion(q)
    q.multiply(new Quaternion().setFromAxisAngle(Y, yaw))
    return { position: pos, quaternion: q }
  }, [along, side, yaw, radius])

  useFrame(() => {
    const g = sinker.current
    if (!g) return
    const fromTop = Math.abs((progress.get() - day) * rollSettings.dayAngle + rollSettings.offset + MathUtils.radToDeg(along))
    const t = MathUtils.smoothstep(fromTop, sinkSettings.start, sinkSettings.end)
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
      <group ref={sinker}>{children}</group>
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
