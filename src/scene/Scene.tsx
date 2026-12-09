import { OrbitControls } from '@react-three/drei'
import { useControls } from 'leva'
import { CameraRig } from './CameraRig'
import { ModelGallery } from './ModelGallery'
import { NoelLights } from './NoelLights'
import { RollingWorld } from './RollingWorld'

export function Scene() {
  const { view, orbit, background } = useControls('View', {
    view: { value: 'snowball', options: ['snowball', 'gallery'] },
    orbit: { value: false, hint: 'Free camera to inspect the scene (disables rolling)' },
    background: '#1238c8',
  })

  return (
    <>
      <color attach="background" args={[background]} />
      <NoelLights />
      {view === 'snowball' ? (
        <>
          <CameraRig enabled={!orbit} />
          {orbit ? <OrbitControls makeDefault /> : null}
          <RollingWorld inputEnabled={!orbit} />
        </>
      ) : (
        <>
          <ModelGallery />
          <OrbitControls makeDefault />
        </>
      )}
    </>
  )
}
