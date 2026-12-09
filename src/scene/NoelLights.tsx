import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { ACESFilmicToneMapping, PMREMGenerator } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { useControls, folder } from 'leva'
import { NOEL_LIGHTING as L } from '../assets/catalog'

/**
 * The 3DGarden Noël light rig: ACES, RoomEnvironment, key + fill + rim + sky + ambient.
 * Defaults are the collection's own values; everything is tweakable in the debug panel.
 */
export function NoelLights({ distance = 10 }: { distance?: number }) {
  const { gl, scene } = useThree()
  const l = useControls('Lights', {
    rig: folder(
      {
        exposure: { value: L.exposure, min: 0, max: 3, step: 0.01 },
        environment: { value: L.environmentIntensity, min: 0, max: 2, step: 0.01 },
        key: { value: L.key.intensity, min: 0, max: 8, step: 0.05 },
        fill: { value: L.fill.intensity, min: 0, max: 3, step: 0.01 },
        rim: { value: L.rim.intensity, min: 0, max: 5, step: 0.05 },
        sky: { value: L.hemisphere, min: 0, max: 2, step: 0.01 },
        ambient: { value: L.ambient, min: 0, max: 1, step: 0.005 },
        shadows: true,
      },
      { collapsed: true },
    ),
  })

  useEffect(() => {
    gl.toneMapping = ACESFilmicToneMapping
    const pmrem = new PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    return () => {
      scene.environment = null
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])

  useEffect(() => {
    gl.toneMappingExposure = l.exposure
    scene.environmentIntensity = l.environment
  }, [gl, scene, l.exposure, l.environment])

  const [kx, ky, kz] = L.key.direction
  return (
    <>
      <directionalLight
        position={[kx * distance, ky * distance, kz * distance]}
        intensity={l.key}
        castShadow={l.shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <directionalLight position={L.fill.position} intensity={l.fill} />
      <directionalLight position={L.rim.position} intensity={l.rim} />
      <hemisphereLight args={['#ffffff', '#3a3a3a', l.sky]} />
      <ambientLight intensity={l.ambient} />
    </>
  )
}
