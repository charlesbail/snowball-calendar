import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { MathUtils, type Group } from 'three'
import { DRACO_PATH, GIFTS, modelUrl } from '../assets/catalog'
import { DAY_COUNT, progress, rollSettings } from '../state/roll'
import { useSnowballRadius } from './Snowball'

/**
 * Treadmill: each day lives at its own angle around the sphere's X axis
 * (day d at -d × dayAngle), so the angles repeat every 360 / dayAngle days.
 * Only the days close to the current one are mounted, and a day shrinks into
 * the snow as it rolls away, so two days sharing the same spot never show together.
 */

/** Days mounted on each side of the current one. */
const WINDOW = 2

export const sinkSettings = {
  /** Angle from the top (degrees) where a day starts sinking. */
  start: 25,
  /** Angle where it is fully gone. */
  end: 80,
}

export function DaySlots() {
  const [center, setCenter] = useState(() => Math.round(progress.get()))

  useEffect(
    () =>
      progress.on('change', (p) => {
        const c = Math.round(p)
        setCenter((prev) => (prev === c ? prev : c))
      }),
    [],
  )

  const days = useMemo(() => {
    const list: number[] = []
    for (let d = center - WINDOW; d <= center + WINDOW; d++) if (d >= 0 && d < DAY_COUNT) list.push(d)
    return list
  }, [center])

  return (
    <>
      {days.map((d) => (
        <DaySlot key={d} day={d} />
      ))}
    </>
  )
}

function DaySlot({ day }: { day: number }) {
  const radius = useSnowballRadius()
  const pivot = useRef<Group>(null)
  const content = useRef<Group>(null)

  useFrame(() => {
    if (!pivot.current || !content.current) return
    const a = MathUtils.degToRad(rollSettings.dayAngle)
    pivot.current.rotation.x = -day * a
    // How far this day is from the top, in degrees, right now.
    const fromTop = Math.abs((progress.get() - day) * rollSettings.dayAngle)
    const t = MathUtils.smoothstep(fromTop, sinkSettings.start, sinkSettings.end)
    const s = 1 - t
    content.current.visible = s > 0.001
    content.current.scale.setScalar(Math.max(s, 0.0001))
    // Sink below the surface as it shrinks.
    content.current.position.y = radius - t * 0.25
  })

  return (
    <group ref={pivot}>
      <group ref={content} position={[0, radius, 0]}>
        <Suspense fallback={null}>
          <PlaceholderGift day={day} />
        </Suspense>
      </group>
    </group>
  )
}

/** Step 4 placeholder: one of the 6 Noël gifts per day. Real day content comes in step 5. */
function PlaceholderGift({ day }: { day: number }) {
  const gift = GIFTS[day % GIFTS.length]
  const { scene } = useGLTF(modelUrl(gift.slug), DRACO_PATH)
  const clone = useMemo(() => {
    const c = scene.clone(true)
    c.traverse((o) => {
      o.castShadow = true
      o.receiveShadow = true
    })
    return c
  }, [scene])
  const width = gift.size[0] > 1 ? 0.95 : 0.55
  return <primitive object={clone} scale={width / gift.size[0]} rotation={[0, -0.5 + day * 0.7, 0]} />
}

GIFTS.forEach((g) => useGLTF.preload(modelUrl(g.slug), DRACO_PATH))
