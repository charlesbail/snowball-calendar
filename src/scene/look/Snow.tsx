import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ShaderMaterial } from 'three'
import { progress } from '../../state/roll'

/**
 * Soft falling snow, in front of and behind the snowball. Flakes also drift with the roll,
 * so fast scrolling streaks the snow (a bit of scroll-speed feedback for free).
 */
export interface SnowSettings {
  count: number
  size: number
  speed: number
  opacity: number
  /** How much the roll pushes the flakes (world units per day). */
  scrollPush: number
  color: string
}

export function Snow({ settings }: { settings: SnowSettings }) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry()
    const n = settings.count
    const pos = new Float32Array(n * 3)
    const seed = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 7
      pos[i * 3 + 1] = (Math.random() - 0.5) * 10
      pos[i * 3 + 2] = -4 + Math.random() * 8 // behind and in front of the ball
      seed[i] = Math.random()
    }
    g.setAttribute('position', new BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new BufferAttribute(seed, 1))
    return g
  }, [settings.count])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uScroll: { value: 0 },
          uSize: { value: 1 },
          uSpeed: { value: 1 },
          uOpacity: { value: 1 },
          uColor: { value: new Color() },
          uPixelRatio: { value: 1 },
        },
        vertexShader: /* glsl */ `
          attribute float aSeed;
          uniform float uTime;
          uniform float uScroll;
          uniform float uSize;
          uniform float uSpeed;
          uniform float uPixelRatio;
          varying float vAlpha;
          void main() {
            vec3 p = position;
            float fall = uTime * uSpeed * (0.25 + aSeed * 0.5);
            p.y = mod(p.y - fall + uScroll * (0.6 + aSeed), 10.0) - 5.0;
            p.x += sin(uTime * 0.7 + aSeed * 40.0) * 0.15;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = uSize * uPixelRatio * (0.6 + aSeed) * (30.0 / -mv.z);
            vAlpha = 0.35 + 0.65 * aSeed;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.0, d);
            gl_FragColor = vec4(uColor, a * vAlpha * uOpacity);
          }
        `,
      }),
    [],
  )

  useFrame((state) => {
    const u = material.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uScroll.value = progress.get() * settings.scrollPush
    u.uSize.value = settings.size
    u.uSpeed.value = settings.speed
    u.uOpacity.value = settings.opacity
    u.uColor.value.set(settings.color)
    u.uPixelRatio.value = state.gl.getPixelRatio()
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
