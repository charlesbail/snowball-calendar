import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, ShaderMaterial, Vector2 } from 'three'
import { progress } from '../../state/roll'
import { numberGLSL, numberUniforms, updateNumberUniforms } from '../ui/dayNumber'

/**
 * Full-screen background drawn in the scene, with the big day number blended into it (ui/dayNumber.ts):
 * several radial gradients with a halo behind the snowball. The halo breathes and the
 * palette drifts between cobalt and deep navy as you scroll (FigCraft comment), looping.
 */

export interface BackgroundSettings {
  cobalt: string
  navy: string
  edge: string
  top: string
  /** Halo radius (fraction of screen height). */
  halo: number
  /** How much scrolling changes halo and palette. */
  scrollAmount: number
  /** Days per full loop of the palette. */
  loopDays: number
  /** Screen position of the halo centre (0..1, y up). */
  center: [number, number]
}

const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.9999, 1.0);
}
`

const fragment = /* glsl */ `
uniform vec2 uRes;
uniform vec2 uCenter;
uniform float uHalo;
uniform float uPhase;
uniform float uScroll;
uniform float uTime;
uniform vec3 uCobalt;
uniform vec3 uNavy;
uniform vec3 uEdge;
uniform vec3 uTop;
varying vec2 vUv;
${numberGLSL}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = vUv - uCenter;
  p.x *= aspect;
  float r = length(p);

  // Palette drifts cobalt <-> navy with the scroll, looping.
  float drift = 0.5 + 0.5 * sin(uPhase);
  vec3 core = mix(uCobalt, mix(uCobalt, uNavy, 0.55), drift * uScroll);
  vec3 deep = mix(uNavy, uNavy * 0.6, drift * uScroll);

  // Mockup: deep navy right behind the ball, a cobalt halo ring around it, violet at the edges.
  // The halo breathes with the scroll.
  float halo = uHalo * (1.0 + 0.18 * sin(uPhase * 1.7) * uScroll + 0.03 * sin(uTime * 0.6));
  float ring = smoothstep(halo * 0.55, halo * 1.15, r) * (1.0 - smoothstep(halo * 1.3, halo * 2.4, r) * 0.45);
  vec3 col = mix(deep, core, ring);

  // Violet glow from the side edges and corners.
  vec2 q = vUv - 0.5;
  float edge = smoothstep(0.42, 0.85, abs(q.x) * 1.5 + abs(q.y) * 0.5);
  col = mix(col, uEdge, edge * 0.45);

  // A cooler light from the top.
  col = mix(col, uTop, smoothstep(0.7, 1.1, vUv.y) * 0.3);

  // The big day number, overlay-blended over the gradient (the ball is drawn over it).
  col = applyDayNumber(col, vUv, uRes);

  // Tiny dither so gradients don't band.
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

export function GradientBackground({ settings }: { settings: BackgroundSettings }) {
  const size = useThree((s) => s.size)
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        depthWrite: false,
        depthTest: false,
        uniforms: {
          uRes: { value: new Vector2(1, 1) },
          uCenter: { value: new Vector2(0.5, 0.5) },
          uHalo: { value: 0.5 },
          uPhase: { value: 0 },
          uScroll: { value: 1 },
          uTime: { value: 0 },
          uCobalt: { value: new Color() },
          uNavy: { value: new Color() },
          uEdge: { value: new Color() },
          uTop: { value: new Color() },
          ...numberUniforms,
        },
      }),
    [],
  )

  useFrame((state) => {
    const u = material.uniforms
    u.uRes.value.set(size.width, size.height)
    u.uCenter.value.set(settings.center[0], settings.center[1])
    u.uHalo.value = settings.halo
    u.uScroll.value = settings.scrollAmount
    u.uPhase.value = (progress.get() / Math.max(settings.loopDays, 0.1)) * Math.PI * 2
    u.uTime.value = state.clock.elapsedTime
    u.uCobalt.value.set(settings.cobalt)
    u.uNavy.value.set(settings.navy)
    u.uEdge.value.set(settings.edge)
    u.uTop.value.set(settings.top)
    updateNumberUniforms()
  })

  return (
    <mesh frustumCulled={false} renderOrder={-1000} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}
