import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Html, Sparkles } from '@react-three/drei'
import { animate, motionValue } from 'motion'
import { ExtrudeGeometry, MathUtils, Shape, type Group } from 'three'
import { DAYS, FINALE_DAY } from '../../content/days'
import type { GiftPart, GiftVariant } from '../../content/layout'
import { openGift, useOpened } from '../../state/opened'
import { progress } from '../../state/roll'
import { speed, speedSettings } from '../../state/speed'
import { useGiftModel } from './useTintedModel'

/**
 * The gift of the day. Tap it (when it's the current day) to open it:
 * squash, hop and spin, pop, then a glowing star rises with the day's text.
 * Rolling the ball squashes it, and it springs back like jelly when the ball stops.
 * The opened state is saved, so an opened day shows its star straight away.
 */

/** Opening timeline, 0 → 1. */
const REVEAL_SECONDS = 1.7
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const backOut = (t: number, s = 2.2) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2)
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

export function Gift({
  day,
  variant,
  isCurrent,
  replayToken,
}: {
  day: number
  variant: GiftVariant
  isCurrent: boolean
  replayToken: number
}) {
  const opened = useOpened(day)
  const open = useMemo(() => motionValue(opened ? 1 : 0), []) // eslint-disable-line react-hooks/exhaustive-deps
  const giftRef = useRef<Group>(null)
  const squashRef = useRef<Group>(null)
  // Squash spring state: x = height change (0.1 = 10 % taller), vel per second. Each day's gift
  // gets a slightly different stiffness, so neighbours never wobble in step.
  const squashState = useRef({ x: 0, vel: 0, lastNorm: 0, jitter: 0.9 + 0.2 * Math.abs(Math.sin(day * 12.9898)) })
  const starRef = useRef<Group>(null)
  const sparkRef = useRef<Group>(null)
  const labelRef = useRef<HTMLDivElement>(null)
  const finale = day === FINALE_DAY - 1
  const content = DAYS[day]
  const height = variant.parts[0].width * 0.9

  const play = () => {
    open.jump(0)
    animate(open, 1, { duration: REVEAL_SECONDS, ease: 'linear' })
  }

  // Debug "replay reveal" on the current day.
  const firstToken = useRef(replayToken)
  useEffect(() => {
    if (replayToken !== firstToken.current && isCurrent) {
      openGift(day)
      play()
    }
  }, [replayToken]) // eslint-disable-line react-hooks/exhaustive-deps

  // Reset closed gifts (e.g. "reset opened" in the debug panel).
  useEffect(() => {
    if (!opened) open.jump(0)
  }, [opened, open])

  const onTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 8) return // it was a drag, not a tap
    if (!isCurrent || Math.abs(progress.get() - day) > 0.15) return
    if (open.get() > 0) return
    openGift(day)
    play()
  }

  useFrame((state, delta) => {
    // Squash and stretch from the roll: pressed down while rolling, springs up tall and
    // wobbles like jelly when the ball stops. Scales from the base, so it stays on the snow.
    const sq = squashRef.current
    if (sq) {
      const k = speedSettings
      const st = squashState.current
      const dt = Math.min(delta, 1 / 30)
      if (dt > 0) {
        const stiffness = k.giftSquashStiffness * st.jitter
        const target = -k.giftSquash * speed.norm
        // Slowing down kicks the spring upwards, so the gift springs up tall when the ball stops.
        // (Speeding up needs no kick: the squash target already presses it down.)
        // Scaled by the spring's frequency, so giftJolt ≈ the extra height after a full-speed stop.
        const dn = speed.norm - st.lastNorm
        if (dn < 0) st.vel -= k.giftJolt * dn * Math.sqrt(stiffness)
        st.vel += (stiffness * (target - st.x) - k.giftSquashDamping * st.vel) * dt
        st.x = MathUtils.clamp(st.x + st.vel * dt, -0.45, 0.6)
      }
      st.lastNorm = speed.norm
      const sy = 1 + st.x
      const sxz = Math.pow(sy, -0.5 * k.giftBulge)
      sq.scale.set(sxz, sy, sxz)
    }

    const o = open.get()
    const g = giftRef.current
    if (g) {
      const t1 = clamp01(o / 0.22)
      const t2 = clamp01((o - 0.22) / 0.22)
      const t3 = clamp01((o - 0.42) / 0.12)
      const squash = Math.sin(Math.PI * t1)
      const hop = Math.sin(Math.PI * t2)
      const sy = 1 - 0.28 * squash + 0.18 * hop
      const sxz = 1 + 0.16 * squash - 0.06 * hop
      const pop = (1 - t3) * (1 + 0.35 * Math.sin(Math.PI * Math.min(t3 * 2, 1)) * (t3 < 0.5 ? 1 : 0))
      g.scale.set(sxz * pop, sy * pop, sxz * pop)
      g.position.y = hop * 0.35 * height
      g.rotation.y = easeOut(t2) * Math.PI * 2
      g.visible = pop > 0.001
    }

    const t4 = clamp01((o - 0.45) / 0.35)
    const star = starRef.current
    if (star) {
      const size = (finale ? 0.6 : 0.42) * backOut(t4)
      star.visible = t4 > 0
      star.scale.setScalar(Math.max(size, 0.0001))
      star.position.y = 0.2 + height * (0.4 + 0.5 * easeOut(t4)) + Math.sin(state.clock.elapsedTime * 2) * 0.03 * t4
      star.rotation.y = state.clock.elapsedTime * 1.4
    }
    if (sparkRef.current) sparkRef.current.visible = t4 > 0
    if (labelRef.current) {
      const show = o >= 0.8 && isCurrent && Math.abs(progress.get() - day) < 0.3
      labelRef.current.style.opacity = show ? '1' : '0'
      labelRef.current.style.transform = `translateY(${show ? '0' : '8px'})`
    }
  })

  return (
    <group scale={variant.scale}>
      <group ref={squashRef}>
        <group ref={giftRef} onClick={onTap}>
          {variant.parts.map((part, i) => (
            <GiftPartModel key={i} part={part} />
          ))}
        </group>
      </group>

      <group ref={starRef} visible={false}>
        <Star />
        <Html center position={[0, 1.6, 0]} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div ref={labelRef} className="reveal-label" style={{ opacity: 0 }}>
            <strong>{content.title}</strong>
            <span>{content.text}</span>
          </div>
        </Html>
      </group>

      <group ref={sparkRef} visible={false}>
        <Sparkles
          count={finale ? 60 : 28}
          scale={[1.4, 1.2, 1.4]}
          position={[0, height + 0.5, 0]}
          size={finale ? 5 : 3.5}
          speed={0.6}
          color="#fff3c4"
        />
      </group>
    </group>
  )
}

function GiftPartModel({ part }: { part: GiftPart }) {
  const model = useGiftModel(part.model.slug, part.hue)
  const scale = part.width / part.model.size[0]
  return (
    <primitive
      object={model}
      scale={scale}
      position={[part.offset[0], 0, part.offset[1]]}
      rotation={[0, part.yaw, part.tilt]}
    />
  )
}

let starGeometry: ExtrudeGeometry | null = null
function getStarGeometry() {
  if (starGeometry) return starGeometry
  const shape = new Shape()
  const points = 5
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? 0.5 : 0.22
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  starGeometry = new ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 4,
  })
  starGeometry.center()
  return starGeometry
}

function Star() {
  return (
    <mesh geometry={getStarGeometry()} castShadow rotation={[0, 0, MathUtils.degToRad(0)]}>
      <meshStandardMaterial
        color="#ffd34d"
        emissive="#ffb300"
        emissiveIntensity={1.6}
        roughness={0.35}
        metalness={0.1}
        toneMapped={false}
      />
    </mesh>
  )
}
