import { Suspense, useMemo } from 'react'
import { OrbitControls, useGLTF } from '@react-three/drei'
import { useControls } from 'leva'
import { DRACO_PATH, GIFTS, modelUrl } from '../assets/catalog'
import { CameraRig } from './CameraRig'
import { ModelGallery } from './ModelGallery'
import { NoelLights } from './NoelLights'
import { Snowball } from './Snowball'

export function Scene() {
  const { view, orbit, background, previewGift } = useControls('View', {
    view: { value: 'snowball', options: ['snowball', 'gallery'] },
    orbit: { value: false, hint: 'Free camera to inspect the scene' },
    background: '#1238c8',
    previewGift: { value: true, label: 'preview gift', hint: 'Temporary gift to check framing (real gifts in step 5)' },
  })

  return (
    <>
      <color attach="background" args={[background]} />
      <NoelLights />
      {view === 'snowball' ? (
        <>
          <CameraRig enabled={!orbit} />
          <Snowball>
            {previewGift && (
              <Suspense fallback={null}>
                <PreviewGift />
              </Suspense>
            )}
          </Snowball>
        </>
      ) : (
        <ModelGallery />
      )}
      {(orbit || view === 'gallery') && <OrbitControls makeDefault />}
    </>
  )
}

/** Temporary: one gift on the top of the ball, sized like the mockup (~half the sphere's width). */
function PreviewGift() {
  const gift = GIFTS[4] // gift-pack-01
  const { scene } = useGLTF(modelUrl(gift.slug), DRACO_PATH)
  const clone = useMemo(() => scene.clone(true), [scene])
  const scale = 1.0 / gift.size[0]
  useMemo(() => clone.traverse((o) => ((o.castShadow = true), (o.receiveShadow = true))), [clone])
  return <primitive object={clone} scale={scale} position={[0, 0.97, 0]} rotation={[0, -0.5, 0]} />
}
