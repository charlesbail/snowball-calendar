import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { MathUtils, type Group } from 'three'
import { ALL_MODELS, DRACO_PATH, modelUrl } from '../assets/catalog'
import { giftVariant, layoutProps } from '../content/layout'
import { DAY_COUNT, progress, rollSettings } from '../state/roll'
import { Gift } from './content/Gift'
import { Prop } from './content/Prop'
import { useContentSettings } from './content/settings'
import { SurfaceItem } from './content/SurfaceItem'

/**
 * Treadmill: each day lives at its own angle around the sphere's X axis
 * (day d at -d × dayAngle), so the angles repeat every 360 / dayAngle days.
 * Only the days close to the current one are mounted, and every item sinks into
 * the snow as it rolls away from the top (see SurfaceItem), so days sharing a spot
 * never show together.
 */

/** Days mounted on each side of the current one. */
const WINDOW = 2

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
        <DaySlot key={d} day={d} isCurrent={d === center} />
      ))}
    </>
  )
}

function DaySlot({ day, isCurrent }: { day: number; isCurrent: boolean }) {
  const s = useContentSettings()
  const dayAngle = rollSettings.dayAngle
  const variant = useMemo(() => giftVariant(day, s.giftSize), [day, s.giftSize])
  const props = useMemo(
    () => layoutProps(day, { ...s, dayAngle }),
    [day, s.seed, s.propCount, s.propSize, s.spread, s.alongSpan, s.giftClear, dayAngle], // eslint-disable-line react-hooks/exhaustive-deps
  )

  // Footprints on the snow, for the mounds.
  const giftFootprint = useMemo(
    () =>
      variant.scale *
      Math.max(...variant.parts.map((p) => Math.hypot(p.offset[0], p.offset[1]) + p.width / 2)) *
      0.75,
    [variant],
  )
  const giftHeight = useMemo(
    () => variant.scale * Math.max(...variant.parts.map((p) => (p.model.size[1] * p.width) / p.model.size[0])),
    [variant],
  )

  const pivot = useRef<Group>(null)
  // Per frame, so changing the day angle in the debug panel applies live.
  useFrame(() => {
    if (pivot.current) pivot.current.rotation.x = -day * MathUtils.degToRad(rollSettings.dayAngle)
  })

  return (
    <group ref={pivot}>
      <SurfaceItem day={day} footprint={giftFootprint} height={giftHeight} isGift>
        <Suspense fallback={null}>
          <Gift day={day} variant={variant} isCurrent={isCurrent} replayToken={s.replayToken} />
        </Suspense>
      </SurfaceItem>
      {props.map((p, i) => (
        <SurfaceItem
          key={`${p.prop.slug}-${i}`}
          day={day}
          along={p.along}
          side={p.side}
          yaw={p.yaw}
          footprint={(Math.max(p.prop.size[0], p.prop.size[2]) * p.scale) / 2}
          height={p.prop.size[1] * p.scale}
        >
          <Suspense fallback={null}>
            <Prop placement={p} />
          </Suspense>
        </SurfaceItem>
      ))}
    </group>
  )
}

ALL_MODELS.forEach((m) => useGLTF.preload(modelUrl(m.slug), DRACO_PATH))
