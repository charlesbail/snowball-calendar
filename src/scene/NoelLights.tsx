import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { ACESFilmicToneMapping, PMREMGenerator } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { NOEL_LIGHTING as L } from '../assets/catalog'

/** The 3DGarden Noël light rig: ACES, RoomEnvironment, key + fill + rim + sky + ambient. */
export function NoelLights({ distance = 10 }: { distance?: number }) {
  const { gl, scene } = useThree()

  useEffect(() => {
    gl.toneMapping = ACESFilmicToneMapping
    gl.toneMappingExposure = L.exposure
    const pmrem = new PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = L.environmentIntensity
    return () => {
      scene.environment = null
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])

  const [kx, ky, kz] = L.key.direction
  return (
    <>
      <directionalLight
        position={[kx * distance, ky * distance, kz * distance]}
        intensity={L.key.intensity}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <directionalLight position={L.fill.position} intensity={L.fill.intensity} />
      <directionalLight position={L.rim.position} intensity={L.rim.intensity} />
      <hemisphereLight args={['#ffffff', '#3a3a3a', L.hemisphere]} />
      <ambientLight intensity={L.ambient} />
    </>
  )
}
