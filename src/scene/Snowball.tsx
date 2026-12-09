import { createContext, forwardRef, useContext, useEffect, useMemo } from 'react'
import { IcosahedronGeometry, Vector3, type Group } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SimplexNoise } from 'three/examples/jsm/math/SimplexNoise.js'
import { useControls, folder } from 'leva'

/**
 * The snowball: an icosphere pushed in and out with layered noise so it reads as packed snow,
 * not a perfect ball (FigCraft comment: "small displacement or noise").
 * Children (gifts, props) go inside the returned group and roll with it.
 */

export interface SnowballSettings {
  radius: number
  detail: number
  /** Big, slow bumps (lumps of packed snow). */
  lumpAmount: number
  lumpScale: number
  /** Small, fast grain on top. */
  grainAmount: number
  grainScale: number
  seed: number
}

function buildGeometry(s: SnowballSettings) {
  // Icosphere = even triangles everywhere (no pinched poles like a UV sphere).
  const ico = new IcosahedronGeometry(1, s.detail)
  ico.deleteAttribute('normal')
  ico.deleteAttribute('uv')
  const geo = mergeVertices(ico) // shared vertices -> smooth normals after displacement
  ico.dispose()

  const rng = mulberry32(s.seed)
  const noise = new SimplexNoise({ random: rng })
  const pos = geo.getAttribute('position')
  const v = new Vector3()

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize()
    const lump =
      noise.noise3d(v.x * s.lumpScale, v.y * s.lumpScale, v.z * s.lumpScale) * 0.7 +
      noise.noise3d(v.x * s.lumpScale * 2.1, v.y * s.lumpScale * 2.1, v.z * s.lumpScale * 2.1) * 0.3
    const grain = noise.noise3d(v.x * s.grainScale, v.y * s.grainScale, v.z * s.grainScale)
    const r = s.radius * (1 + lump * s.lumpAmount + grain * s.grainAmount)
    pos.setXYZ(i, v.x * r, v.y * r, v.z * r)
  }

  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** Small seeded RNG so the same seed always gives the same snowball. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Radius of the snowball, for children that need to sit on its surface. */
export const SnowballRadius = createContext(1)
export const useSnowballRadius = () => useContext(SnowballRadius)

export const Snowball = forwardRef<Group, { children?: React.ReactNode }>(function Snowball(
  { children },
  ref,
) {
  const s = useControls('Snowball', {
    shape: folder({
      radius: { value: 1, min: 0.5, max: 2, step: 0.01 },
      detail: { value: 40, min: 8, max: 80, step: 1, hint: 'Icosphere subdivisions' },
      lumpAmount: { value: 0.03, min: 0, max: 0.15, step: 0.001, label: 'lumps' },
      lumpScale: { value: 1.6, min: 0.2, max: 6, step: 0.05, label: 'lump size' },
      grainAmount: { value: 0.004, min: 0, max: 0.03, step: 0.0005, label: 'grain' },
      grainScale: { value: 18, min: 4, max: 60, step: 0.5, label: 'grain size' },
      seed: { value: 7, min: 0, max: 999, step: 1 },
    }),
    material: folder({
      color: '#e9edf5',
      roughness: { value: 0.85, min: 0, max: 1, step: 0.01 },
      sheen: { value: 0.5, min: 0, max: 1, step: 0.01, hint: 'Soft velvet highlight, clay feel' },
      sheenColor: '#cfe0ff',
      envIntensity: { value: 0.55, min: 0, max: 3, step: 0.05 },
    }),
  })

  const geometry = useMemo(
    () => buildGeometry(s),
    [s.radius, s.detail, s.lumpAmount, s.lumpScale, s.grainAmount, s.grainScale, s.seed],
  )
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <group ref={ref}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={s.color}
          roughness={s.roughness}
          sheen={s.sheen}
          sheenColor={s.sheenColor}
          sheenRoughness={0.8}
          envMapIntensity={s.envIntensity}
        />
      </mesh>
      <SnowballRadius.Provider value={s.radius}>{children}</SnowballRadius.Provider>
    </group>
  )
})
