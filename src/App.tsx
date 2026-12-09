import { Canvas } from '@react-three/fiber'
import { Leva } from 'leva'
import { PanelToolbar } from './debug/PanelToolbar'
import { Scene } from './scene/Scene'

export function App() {
  return (
    <>
      <div className="stage">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 3, 11], fov: 30 }}
          gl={{ antialias: true }}
          shadows
        >
          <Scene />
        </Canvas>
      </div>
      <Leva collapsed titleBar={{ title: <PanelToolbar /> }} />
    </>
  )
}
