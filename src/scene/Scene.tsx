import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useControls } from 'leva'
import type { Mesh } from 'three'
import { ModelGallery } from './ModelGallery'
import { NoelLights } from './NoelLights'

/**
 * Temporary scene. "gallery" checks the 3DGarden models (step 2);
 * "placeholder" is the step 1 sphere. Both are replaced by the snowball in step 3.
 */
export function Scene() {
  const { view } = useControls('View', {
    view: { value: 'gallery', options: ['gallery', 'placeholder'] },
  })

  return (
    <>
      <color attach="background" args={['#0b1f6b']} />
      <NoelLights />
      {view === 'gallery' ? <ModelGallery /> : <Placeholder />}
      <OrbitControls enablePan makeDefault />
    </>
  )
}

function Placeholder() {
  const sphere = useRef<Mesh>(null)
  const { color, spin, radius } = useControls('Placeholder', {
    color: '#f4f6ff',
    spin: { value: 0.3, min: -2, max: 2, step: 0.01 },
    radius: { value: 1.4, min: 0.5, max: 3, step: 0.05 },
  })

  useFrame((_, dt) => {
    if (sphere.current) sphere.current.rotation.x += spin * dt
  })

  return (
    <mesh ref={sphere} position={[0, -0.6, 0]} castShadow receiveShadow>
      <sphereGeometry args={[radius, 64, 64]} />
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  )
}
