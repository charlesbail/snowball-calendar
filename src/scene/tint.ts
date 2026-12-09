import { Material, Mesh, MeshStandardMaterial, type Object3D } from 'three'

/**
 * All Noël models share one texture atlas, so we recolour in the shader:
 * after the atlas colour is sampled we rotate its hue, change saturation and lift it towards white.
 *
 * - Gifts: each variant gets its own hue; saturation is shared.
 * - Props: hue 0, saturation ~0, lift ~0.4 -> the white clay look of the mockup.
 *
 * Uniform objects can be shared between materials, so one debug slider updates every prop at once.
 */

export interface Uniform<T> {
  value: T
}

export interface TintUniforms {
  uHue: Uniform<number> // radians
  uSat: Uniform<number> // 0 = grey, 1 = original, >1 = punchier
  uLift: Uniform<number> // 0 = original, 1 = white
}

const HUE_GLSL = /* glsl */ `
uniform float uHue;
uniform float uSat;
uniform float uLift;
vec3 tintColor(vec3 c) {
  const vec3 k = vec3(0.57735);
  float ca = cos(uHue);
  c = c * ca + cross(k, c) * sin(uHue) + k * dot(k, c) * (1.0 - ca);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  return mix(c, vec3(1.0), uLift);
}
`

export function makeTintedMaterial(source: Material, uniforms: TintUniforms): MeshStandardMaterial {
  const base = source as MeshStandardMaterial
  const mat = base.clone()
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HUE_GLSL}`)
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = tintColor(diffuseColor.rgb);')
  }
  // Every tinted material compiles to the same program; only uniforms differ.
  mat.customProgramCacheKey = () => 'noel-tint'
  return mat
}

/** Replace every mesh material in a (cloned) model with a tinted copy. */
export function applyTint(root: Object3D, uniforms: TintUniforms, cache = new Map<Material, Material>()) {
  root.traverse((o) => {
    const mesh = o as Mesh
    if (!mesh.isMesh) return
    mesh.castShadow = true
    mesh.receiveShadow = true
    const swap = (m: Material) => {
      let t = cache.get(m)
      if (!t) {
        t = makeTintedMaterial(m, uniforms)
        cache.set(m, t)
      }
      return t
    }
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material)
  })
  return root
}

/** Shared uniforms: every prop uses these, so the clay look is one set of sliders. */
export const propTint: TintUniforms = {
  uHue: { value: 0 },
  uSat: { value: 0.0 },
  uLift: { value: 0.45 },
}

/** Shared gift saturation/lift; hue is per gift. */
export const giftSat: Uniform<number> = { value: 1.15 }
export const giftLift: Uniform<number> = { value: 0 }
