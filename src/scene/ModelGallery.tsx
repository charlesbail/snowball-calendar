import { Suspense, useMemo } from 'react'
import { Html, useGLTF } from '@react-three/drei'
import { ALL_MODELS, DRACO_PATH, GIFTS, modelUrl, type ModelInfo } from '../assets/catalog'

/**
 * Debug view: every downloaded model on a grid, each scaled to fit one cell,
 * so we can check that all files load and look right.
 */
const CELL = 1.2
const COLS = 9

function GalleryItem({ info, position }: { info: ModelInfo; position: [number, number, number] }) {
  const { scene } = useGLTF(modelUrl(info.slug), DRACO_PATH)
  const clone = useMemo(() => scene.clone(true), [scene])
  const fit = (CELL * 0.8) / Math.max(...info.size)
  const isGift = GIFTS.some((g) => g.slug === info.slug)

  return (
    <group position={position}>
      <primitive object={clone} scale={fit} />
      <Html position={[0, -0.12, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
        <div
          style={{
            font: '600 10px system-ui',
            color: isGift ? '#ffd34d' : '#cfd8ff',
            whiteSpace: 'nowrap',
          }}
        >
          {info.slug}
        </div>
      </Html>
    </group>
  )
}

export function ModelGallery() {
  const rows = Math.ceil(ALL_MODELS.length / COLS)
  return (
    <group position={[-((COLS - 1) * CELL) / 2, 0, -((rows - 1) * CELL) / 2]}>
      {ALL_MODELS.map((info, i) => (
        <Suspense key={info.slug} fallback={null}>
          <GalleryItem info={info} position={[(i % COLS) * CELL, 0, Math.floor(i / COLS) * CELL]} />
        </Suspense>
      ))}
    </group>
  )
}

ALL_MODELS.forEach((m) => useGLTF.preload(modelUrl(m.slug), DRACO_PATH))
