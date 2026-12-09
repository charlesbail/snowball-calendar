import { Canvas } from '@react-three/fiber'
import { Leva } from 'leva'
import { Scene } from './scene/Scene'

export function App() {
  return (
    <>
      <div className="stage">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 1.2, 6], fov: 35 }}
          gl={{ antialias: true }}
          shadows
        >
          <Scene />
        </Canvas>
      </div>
      <Leva collapsed titleBar={{ title: 'Debug' }} />
    </>
  )
}
