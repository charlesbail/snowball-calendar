import { Color, Material, Mesh, MeshStandardMaterial, type Object3D } from 'three'
import { clayUniforms } from './look/clayShader'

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

/**
 * Gifts and props take the snowball's bottom shade too (same colour and amount as the ball,
 * times this), based on where they sit on the ball: the direction from the ball's centre
 * (the world origin) to the fragment. So an item on the lower face is shaded like the snow
 * around it instead of looking pasted on.
 */
export const itemShade: Uniform<number> = { value: 1 }

/**
 * Ghost: the other day, at the bottom of the ball (yesterday, with a 155° day angle), turns
 * see-through and takes a blue tint, like the overlay-blended item under the ball in the
 * mockup, so the gift on top stays the focus. Per fragment, from its angle to the top of the ball.
 */
export const ghostUniforms = {
  uGhost: { value: 1 },
  uGhostColor: { value: new Color('#3f6bff') },
  /** How much of the ghost colour replaces the item colour. */
  uGhostTint: { value: 0.75 },
  uGhostOpacity: { value: 0.45 },
  /** Angles from the top (degrees) where the ghost starts and is full. */
  uGhostStart: { value: 95 },
  uGhostEnd: { value: 135 },
}

const SHADE_GLSL = /* glsl */ `
uniform vec3 uBottomColor;
uniform float uBottomAmount;
uniform float uItemShade;
uniform float uGhost;
uniform vec3 uGhostColor;
uniform float uGhostTint;
uniform float uGhostOpacity;
uniform float uGhostStart;
uniform float uGhostEnd;
varying vec3 vTintWorld;
`

export function makeTintedMaterial(source: Material, uniforms: TintUniforms): MeshStandardMaterial {
  const base = source as MeshStandardMaterial
  const mat = base.clone()
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, {
      uBottomColor: clayUniforms.uBottomColor,
      uBottomAmount: clayUniforms.uBottomAmount,
      uItemShade: itemShade,
      ...ghostUniforms,
    })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTintWorld;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTintWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HUE_GLSL}\n${SHADE_GLSL}`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        diffuseColor.rgb = tintColor(diffuseColor.rgb);
        float shadeUp = smoothstep(-0.95, 0.55, normalize(vTintWorld).y);
        diffuseColor.rgb *= mix(mix(vec3(1.0), uBottomColor, uBottomAmount * uItemShade), vec3(1.0), shadeUp);
        float ghostAngle = degrees(acos(clamp(normalize(vTintWorld).y, -1.0, 1.0)));
        float ghost = uGhost * smoothstep(uGhostStart, max(uGhostEnd, uGhostStart + 0.1), ghostAngle);
        diffuseColor.rgb = mix(diffuseColor.rgb, uGhostColor, ghost * uGhostTint);
        diffuseColor.a *= mix(1.0, uGhostOpacity, ghost);`,
      )
  }
  // Transparent so the ghost can fade (opaque items keep alpha 1 and still write depth).
  mat.transparent = true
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
