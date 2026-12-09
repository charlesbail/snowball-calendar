import { Color, type Material, type WebGLProgramParametersWithUniforms } from 'three'

/**
 * Extra shading for the snowball material (meshPhysicalMaterial), injected with onBeforeCompile:
 *  - clay fingerprint bump: procedural noise in the ball's local space (it rolls with the ball)
 *  - bottom shade: grey-blue towards the underside, like the mockup's lower half
 *  - fresnel rim: a cold glow on the silhouette (feeds the bloom)
 *  - glitter: tiny twinkles in the snow
 * All values are shared uniforms, driven live from the debug panel.
 */

export const clayUniforms = {
  uTime: { value: 0 },
  uClayAmount: { value: 0.35 },
  uClayScale: { value: 22 },
  uBottomColor: { value: new Color('#8e9cc8') },
  uBottomAmount: { value: 0.75 },
  uRimColor: { value: new Color('#bcd4ff') },
  uRimPower: { value: 2.6 },
  uRimIntensity: { value: 0.55 },
  uGlitter: { value: 0.8 },
  uGlitterDensity: { value: 0.012 },
  uGlitterScale: { value: 140 },
}

const NOISE = /* glsl */ `
uniform float uTime;
uniform float uClayAmount;
uniform float uClayScale;
uniform vec3 uBottomColor;
uniform float uBottomAmount;
uniform vec3 uRimColor;
uniform float uRimPower;
uniform float uRimIntensity;
uniform float uGlitter;
uniform float uGlitterDensity;
uniform float uGlitterScale;
varying vec3 vLocalPos;
varying vec3 vWorldNormalGeo;

float clayHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float clayNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(clayHash(i + vec3(0,0,0)), clayHash(i + vec3(1,0,0)), f.x),
                 mix(clayHash(i + vec3(0,1,0)), clayHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(clayHash(i + vec3(0,0,1)), clayHash(i + vec3(1,0,1)), f.x),
                 mix(clayHash(i + vec3(0,1,1)), clayHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// Fingerprint-like ridges: stretched noise bands + a little grain.
float clayHeight(vec3 p) {
  float n = clayNoise(p * uClayScale);
  float ridges = sin((p.x + p.z * 0.7) * uClayScale * 2.2 + n * 6.0) * 0.5 + 0.5;
  return ridges * 0.6 + clayNoise(p * uClayScale * 3.1) * 0.4;
}
// Same idea as three's perturbNormalArb, from screen-space height derivatives.
vec3 clayPerturb(vec3 surfPos, vec3 surfNorm, vec2 dHdxy, float faceDirection) {
  vec3 vSigmaX = normalize(dFdx(surfPos));
  vec3 vSigmaY = normalize(dFdy(surfPos));
  vec3 vN = surfNorm;
  vec3 R1 = cross(vSigmaY, vN);
  vec3 R2 = cross(vN, vSigmaX);
  float fDet = dot(vSigmaX, R1) * faceDirection;
  vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
  return normalize(abs(fDet) * surfNorm - vGrad);
}
`

export function applyClayShader(material: Material) {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, clayUniforms)

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vLocalPos;\nvarying vec3 vWorldNormalGeo;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvLocalPos = position;\nvWorldNormalGeo = normalize(mat3(modelMatrix) * normal);',
      )

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}`)
      // Grey-blue towards the underside (world space, so it stays at the bottom while rolling).
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float up = smoothstep(-0.95, 0.55, vWorldNormalGeo.y);
        diffuseColor.rgb *= mix(mix(vec3(1.0), uBottomColor, uBottomAmount), vec3(1.0), up);`,
      )
      // Clay fingerprint bump.
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        float clayH = clayHeight(vLocalPos) * uClayAmount * 0.02;
        normal = clayPerturb(-vViewPosition, normal, vec2(dFdx(clayH), dFdy(clayH)), faceDirection);`,
      )
      // Rim glow + glitter, added as emission.
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float fres = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), uRimPower);
        totalEmissiveRadiance += uRimColor * fres * uRimIntensity;
        vec3 cell = floor(vLocalPos * uGlitterScale);
        float g = clayHash(cell);
        float twinkle = step(1.0 - uGlitterDensity, g) * (0.5 + 0.5 * sin(uTime * 3.0 + g * 80.0));
        float facing = saturate(dot(normal, normalize(vViewPosition)));
        totalEmissiveRadiance += vec3(twinkle * uGlitter * facing * 2.5);`,
      )
  }
  material.customProgramCacheKey = () => 'snowball-clay'
  material.needsUpdate = true
}
