import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useControls, folder } from 'leva'
import { Color, MathUtils, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import { DAY_COUNT, progress, rollSettings } from '../../state/roll'
import { useSnowballRadius } from '../Snowball'

/**
 * Thin glowing lines on the snowball at the border between two days
 * (FigCraft comment: "line between days to accentuate the limit and the perspective").
 * Each is a great circle through the ball's sides, halfway between two days.
 */
export function DayLines() {
  const radius = useSnowballRadius()
  const c = useControls('Look', {
    'day lines': folder(
      {
        lines: true,
        lineColor: { value: '#cfe2ff', label: 'colour' },
        lineGlow: { value: 2.2, min: 0, max: 8, step: 0.05, label: 'glow', hint: '>1 feeds the bloom' },
        lineWidth: { value: 0.006, min: 0.001, max: 0.03, step: 0.0005, label: 'width' },
        lineLift: { value: 0.012, min: 0, max: 0.08, step: 0.001, label: 'lift', hint: 'Height above the snow' },
      },
      { collapsed: true },
    ),
  })

  const [center, setCenter] = useState(() => Math.round(progress.get()))
  useEffect(() => progress.on('change', (p) => setCenter((prev) => (prev === Math.round(p) ? prev : Math.round(p)))), [])

  // Borders between consecutive days near the current one (b = border after day b).
  const borders = useMemo(() => {
    const list: number[] = []
    for (let b = center - 2; b <= center + 1; b++) if (b >= 0 && b < DAY_COUNT - 1) list.push(b)
    return list
  }, [center])

  if (!c.lines) return null
  return (
    <>
      {borders.map((b) => (
        <DayLine
          key={b}
          border={b}
          radius={radius + c.lineLift}
          width={c.lineWidth}
          color={c.lineColor}
          glow={c.lineGlow}
        />
      ))}
    </>
  )
}

function DayLine({
  border,
  radius,
  width,
  color,
  glow,
}: {
  border: number
  radius: number
  width: number
  color: string
  glow: number
}) {
  const pivot = useRef<Group>(null)
  const mesh = useRef<Mesh>(null)
  const col = useMemo(() => new Color(), [])

  useFrame(() => {
    if (!pivot.current || !mesh.current) return
    const a = MathUtils.degToRad(rollSettings.dayAngle)
    pivot.current.rotation.x = -(border + 0.5) * a
    // Fade lines that are far from the top. Signed: > 0 on the front, < 0 on the back.
    // The back line (towards tomorrow) fades much sooner, like the back sinking,
    // so only one line is ever seen at rest.
    const fromTop = (progress.get() - (border + 0.5)) * rollSettings.dayAngle + rollSettings.offset
    const fade = fromTop >= 0 ? 1 - MathUtils.smoothstep(fromTop, 60, 120) : 1 - MathUtils.smoothstep(-fromTop, 45, 75)
    const m = mesh.current.material as MeshBasicMaterial
    m.color.copy(col.set(color)).multiplyScalar(glow)
    m.opacity = fade
    mesh.current.visible = fade > 0.01
  })

  return (
    <group ref={pivot}>
      {/* A half torus in the XY plane (from +X over the top to -X); the pivot turns it about X so it
          crosses the roll path at the border. Only half: the other half would wrap under the ball
          and show as a second line next to the neighbouring border. */}
      <mesh ref={mesh}>
        <torusGeometry args={[radius, width, 8, 80, Math.PI]} />
        <meshBasicMaterial transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  )
}
