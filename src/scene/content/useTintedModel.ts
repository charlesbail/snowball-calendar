import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import type { Material } from 'three'
import { DRACO_PATH, modelUrl } from '../../assets/catalog'
import { applyTint, giftLift, giftSat, propTint, type TintUniforms } from '../tint'

/** All props share one tinted material per source material (shared clay uniforms). */
const propCache = new Map<Material, Material>()
/** Gifts get one tinted material per (source material, hue). */
const giftCache = new Map<string, Map<Material, Material>>()

export function usePropModel(slug: string) {
  const { scene } = useGLTF(modelUrl(slug), DRACO_PATH)
  return useMemo(() => applyTint(scene.clone(true), propTint, propCache), [scene])
}

export function useGiftModel(slug: string, hue: number) {
  const { scene } = useGLTF(modelUrl(slug), DRACO_PATH)
  return useMemo(() => {
    const key = hue.toFixed(3)
    let cache = giftCache.get(key)
    if (!cache) {
      cache = new Map()
      giftCache.set(key, cache)
    }
    const uniforms: TintUniforms = { uHue: { value: hue }, uSat: giftSat, uLift: giftLift }
    return applyTint(scene.clone(true), uniforms, cache)
  }, [scene, hue])
}
