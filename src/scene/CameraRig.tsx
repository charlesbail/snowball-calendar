import { useLayoutEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { useControls, folder } from 'leva'

/**
 * Mockup framing: camera slightly above, looking at the snowball so it sits
 * a bit below the middle of the iPhone Air screen, ~74% of the screen width.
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

  useLayoutEffect(() => {
    if (!enabled) return
    const a = (c.elevation * Math.PI) / 180
    camera.fov = c.fov
    camera.position.set(0, Math.sin(a) * c.distance + c.lookY, Math.cos(a) * c.distance)
    camera.lookAt(0, c.lookY, 0)
    camera.updateProjectionMatrix()
  }, [camera, enabled, c.fov, c.distance, c.elevation, c.lookY])

  return null
}
