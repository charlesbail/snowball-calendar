import { createContext, forwardRef, useContext, useEffect, useMemo } from 'react'
import { Color, IcosahedronGeometry, MeshPhysicalMaterial, Vector3, type Group } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SimplexNoise } from 'three/examples/jsm/math/SimplexNoise.js'
import { useControls, folder } from 'leva'
import { useFrame } from '@react-three/fiber'
import { mulberry32 } from '../utils/random'
import { Atmosphere } from './look/Atmosphere'
import { applyClayShader, clayUniforms } from './look/clayShader'
import { itemShade } from './tint'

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

/** Radius of the snowball, for children that need to sit on its surface. */
export const SnowballRadius = createContext(1)
export const useSnowballRadius = () => useContext(SnowballRadius)

/** The snowball's own material, shared with the snow mounds so they blend into the ball. */
export const SnowballMaterial = createContext<MeshPhysicalMaterial | null>(null)
export const useSnowballMaterial = () => useContext(SnowballMaterial)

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

  const look = useControls('Snowball', {
    surface: folder({
      clay: { value: clayUniforms.uClayAmount.value, min: 0, max: 2, step: 0.01, hint: 'Fingerprint bump strength' },
      clayScale: { value: clayUniforms.uClayScale.value, min: 2, max: 80, step: 0.5, label: 'clay scale' },
      bottomColor: '#' + clayUniforms.uBottomColor.value.getHexString(),
      bottomAmount: { value: clayUniforms.uBottomAmount.value, min: 0, max: 1, step: 0.01, label: 'bottom shade' },
      rimColor: '#' + clayUniforms.uRimColor.value.getHexString(),
      rimPower: { value: clayUniforms.uRimPower.value, min: 0.5, max: 8, step: 0.05, label: 'rim power' },
      rimIntensity: { value: clayUniforms.uRimIntensity.value, min: 0, max: 4, step: 0.05, label: 'rim glow' },
      glitter: { value: clayUniforms.uGlitter.value, min: 0, max: 3, step: 0.05 },
      glitterDensity: { value: clayUniforms.uGlitterDensity.value, min: 0, max: 0.2, step: 0.001, label: 'glitter density' },
      glitterScale: { value: clayUniforms.uGlitterScale.value, min: 20, max: 400, step: 1, label: 'glitter scale' },
      itemShade: { value: itemShade.value, min: 0, max: 1, step: 0.01, label: 'shade items', hint: 'How much gifts and props take the bottom shade too' },
    }),
    atmosphere: folder(
      {
        atmosphere: true,
        atmoColor: { value: '#7fb0ff', label: 'colour' },
        atmoSize: { value: 1.12, min: 1, max: 1.6, step: 0.005, label: 'size' },
        atmoIntensity: { value: 0.9, min: 0, max: 4, step: 0.05, label: 'intensity' },
        atmoPower: { value: 3, min: 0.5, max: 10, step: 0.1, label: 'falloff' },
      },
      { collapsed: true },
    ),
  })

  useEffect(() => {
    const u = clayUniforms
    u.uClayAmount.value = look.clay
    u.uClayScale.value = look.clayScale
    u.uBottomColor.value.set(look.bottomColor)
    u.uBottomAmount.value = look.bottomAmount
    u.uRimColor.value.set(look.rimColor)
    u.uRimPower.value = look.rimPower
    u.uRimIntensity.value = look.rimIntensity
    u.uGlitter.value = look.glitter
    u.uGlitterDensity.value = look.glitterDensity
    u.uGlitterScale.value = look.glitterScale
    itemShade.value = look.itemShade
  }, [look])

  useFrame((state) => {
    clayUniforms.uTime.value = state.clock.elapsedTime
  })

  const geometry = useMemo(
    () => buildGeometry(s),
    [s.radius, s.detail, s.lumpAmount, s.lumpScale, s.grainAmount, s.grainScale, s.seed],
  )
  useEffect(() => () => geometry.dispose(), [geometry])

  const material = useMemo(() => {
    const m = new MeshPhysicalMaterial({ sheenRoughness: 0.8 })
    applyClayShader(m)
    return m
  }, [])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => {
    material.color = new Color(s.color)
    material.roughness = s.roughness
    material.sheen = s.sheen
    material.sheenColor = new Color(s.sheenColor)
    material.envMapIntensity = s.envIntensity
  }, [material, s.color, s.roughness, s.sheen, s.sheenColor, s.envIntensity])

  return (
    <group ref={ref}>
      <mesh geometry={geometry} material={material} castShadow receiveShadow />
      {look.atmosphere && (
        <Atmosphere
          radius={s.radius * look.atmoSize}
          color={look.atmoColor}
          intensity={look.atmoIntensity}
          power={look.atmoPower}
        />
      )}
      <SnowballRadius.Provider value={s.radius}>
        <SnowballMaterial.Provider value={material}>{children}</SnowballMaterial.Provider>
      </SnowballRadius.Provider>
    </group>
  )
})
