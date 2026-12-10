import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ShaderMaterial } from 'three'
import { progress } from '../../state/roll'
import { speedFeel, speedFeelSettings, speedFeelTuning } from '../../state/speedFeel'

/**
 * Soft falling snow, in front of and behind the snowball. Flakes also drift with the roll,
 * and while rolling each flake stretches into a soft vertical streak (speed feel): longer for
 * the faster flakes, and since the sprite scales with distance, near flakes streak the most.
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
          uStreak: { value: 0 },
        },
        vertexShader: /* glsl */ `
          attribute float aSeed;
          uniform float uTime;
          uniform float uScroll;
          uniform float uSize;
          uniform float uSpeed;
          uniform float uPixelRatio;
          uniform float uStreak;
          varying float vAlpha;
          varying float vLen;
          void main() {
            vec3 p = position;
            float fall = uTime * uSpeed * (0.25 + aSeed * 0.5);
            p.y = mod(p.y - fall + uScroll * (0.6 + aSeed), 10.0) - 5.0;
            p.x += sin(uTime * 0.7 + aSeed * 40.0) * 0.15;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            // Streak length in flake sizes: the faster flakes (higher seed) streak more.
            vLen = min(1.0 + uStreak * (0.6 + aSeed), 14.0); // capped: the sprite is a vLen² square
            gl_PointSize = uSize * uPixelRatio * (0.6 + aSeed) * (30.0 / -mv.z) * vLen;
            vAlpha = 0.35 + 0.65 * aSeed;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying float vAlpha;
          varying float vLen;
          void main() {
            // In flake units: the sprite is vLen flakes wide; the flake is a capsule along y.
            vec2 u = (gl_PointCoord - 0.5) * vLen;
            float h = (vLen - 1.0) * 0.5;
            float d = length(vec2(u.x, max(abs(u.y) - h, 0.0)));
            if (d > 0.5) discard;
            float a = smoothstep(0.5, 0.0, d);
            // Fainter towards both ends, and dimmer overall as it stretches (same light, spread out).
            float along = abs(u.y) / (h + 0.5);
            a *= mix(1.0, 1.0 - along * along, step(0.01, h)) / pow(vLen, 0.35);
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
    u.uStreak.value = speedFeelSettings.streaks
      ? speedFeel.drive * speedFeelSettings.amount * speedFeelTuning.streakLength
      : 0
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
