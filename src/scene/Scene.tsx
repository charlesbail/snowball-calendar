import { OrbitControls } from '@react-three/drei'
import { useControls } from 'leva'
import { CameraRig } from './CameraRig'
import { Look } from './look/Look'
import { ModelGallery } from './ModelGallery'
import { NoelLights } from './NoelLights'
import { RollingWorld } from './RollingWorld'

export function Scene() {
  const { view, orbit, background } = useControls('View', {
    view: { value: 'snowball', options: ['snowball', 'gallery'] },
    orbit: { value: false, hint: 'Free camera to inspect the scene (disables rolling)' },
    background: { value: '#1238c8', hint: 'Flat colour, shown when Look → background → gradient is off' },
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
          <Look />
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
