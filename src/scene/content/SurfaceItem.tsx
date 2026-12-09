import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Quaternion, Vector3, type Group } from 'three'
import { progress, rollSettings } from '../../state/roll'
import { useSnowballRadius } from '../Snowball'

/** Angle from the top (degrees) where an item starts sinking, and where it is gone. */
export const sinkSettings = {
  start: 20,
  end: 132,
  /** How far it sinks below the surface (world units) when gone. */
  depth: 0.55,
}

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
  children,
}: {
  day: number
  along?: number
  side?: number
  yaw?: number
  children: ReactNode
}) {
  const radius = useSnowballRadius()
  const sinker = useRef<Group>(null)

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
  })

  return (
    <group position={position} quaternion={quaternion}>
      <group ref={sinker}>{children}</group>
    </group>
  )
}
