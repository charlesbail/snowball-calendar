import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { useControls, folder } from 'leva'
import { speedFeel, speedFeelSettings, speedFeelTuning } from '../state/speedFeel'

/**
 * Mockup framing: camera slightly above, looking at the snowball so it sits
 * a bit below the middle of the iPhone Air screen, ~74% of the screen width.
 *
 * Speed feel: while rolling, the camera backs off along its line of sight and the lens widens
 * a little (ball smaller, more snow in view), then springs back in when the ball stops.
 */
export function CameraRig({ enabled = true }: { enabled?: boolean }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const c = useControls('Camera', {
    framing: folder({
      fov: { value: 30, min: 10, max: 80, step: 0.5 },
      distance: { value: 11, min: 4, max: 30, step: 0.1 },
      elevation: { value: 20, min: -10, max: 80, step: 0.5, hint: 'Degrees above the horizon' },
      lookY: { value: 0.15, min: -2, max: 2, step: 0.01, hint: 'Aim point height; higher = sphere lower on screen' },
    }),
  })
  const framing = useRef(c)
  framing.current = c
  const applied = useRef(Number.NaN)

  const place = (k: number) => {
    const f = framing.current
    const t = speedFeelTuning
    const a = (f.elevation * Math.PI) / 180
    const d = f.distance * (1 + t.pullBack * k)
    camera.fov = f.fov * (1 + t.widen * k)
    camera.position.set(0, Math.sin(a) * d + f.lookY, Math.cos(a) * d)
    camera.lookAt(0, f.lookY, 0)
    camera.updateProjectionMatrix()
    applied.current = k
  }

  const currentK = () => (speedFeelSettings.camera ? speedFeel.camera * speedFeelSettings.amount : 0)

  useLayoutEffect(() => {
    if (enabled) place(currentK())
  }, [camera, enabled, c.fov, c.distance, c.elevation, c.lookY])

  useFrame(() => {
    if (!enabled) return
    const k = currentK()
    if (Math.abs(k - applied.current) > 1e-5) place(k)
  })

  return null
}
