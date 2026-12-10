import { Canvas } from '@react-three/fiber'
import { Leva } from 'leva'
import { useState } from 'react'
import { canWrite } from 'virtual:panel-settings'
import { PanelToolbar } from './debug/PanelToolbar'
import { Scene } from './scene/Scene'

export function App() {
  // On the dev server the panel is always there. On the deployed site it hides behind a small
  // debug button (top right) and the toolbar gets a close button.
  const [panelOpen, setPanelOpen] = useState(canWrite)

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
      {/* drag: false — Leva's drag handler on the title bar swallows real clicks on the toolbar buttons. */}
      <Leva
        collapsed
        hidden={!panelOpen}
        theme={{ sizes: { titleBarHeight: '62px' } }}
        titleBar={{
          title: <PanelToolbar onClose={canWrite ? undefined : () => setPanelOpen(false)} />,
          drag: false,
        }}
      />
      {!panelOpen && (
        <button type="button" className="debug-toggle" title="Open the debug panel" onClick={() => setPanelOpen(true)}>
          debug
        </button>
      )}
    </>
  )
}
