import { useMemo } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import { BufferAttribute, BufferGeometry, Color, MathUtils, NormalBlending, ShaderMaterial, Vector3 } from 'three'
import { rollSettings } from '../../state/roll'
import { speed } from '../../state/speed'
import { useSnowballRadius } from '../Snowball'

/**
 * Snow tracks, as a powder trail: when the ball rolls fast, puffs of snow are kicked off its
 * surface. Each puff starts on the visible side of the ball, takes some of the surface speed
 * (the spin flings it), pops outwards, then slows down, falls a little, grows and fades.
 * Particles live in world space (portal to the scene root), so the ball rolls away from them.
 */

export const powderSettings = {
  on: true,
  /** Puffs per second at full speed. */
  rate: 220,
  /** Below this fraction of the full speed, nothing is kicked up. */
  threshold: 0.2,
  /** Share of the surface speed given to a puff. */
  kick: 0.18,
  /** Outward pop speed (world units per second). */
  pop: 0.6,
  gravity: 1.2,
  /** Air drag (1/s). */
  drag: 2.5,
  /** Lifetime in seconds. */
  life: 0.9,
  size: 5,
  opacity: 0.4,
  color: '#ffffff',
}

if (import.meta.env.DEV) (window as unknown as { __powder: typeof powderSettings }).__powder = powderSettings

const MAX = 700

export function PowderTrail() {
  const scene = useThree((s) => s.scene)
  const radius = useSnowballRadius()

  const sim = useMemo(() => {
    const geometry = new BufferGeometry()
    const pos = new Float32Array(MAX * 3)
    const alpha = new Float32Array(MAX)
    const size = new Float32Array(MAX)
    geometry.setAttribute('position', new BufferAttribute(pos, 3))
    geometry.setAttribute('aAlpha', new BufferAttribute(alpha, 1))
    geometry.setAttribute('aSize', new BufferAttribute(size, 1))
    return {
      geometry,
      pos,
      alpha,
      size,
      vel: new Float32Array(MAX * 3),
      age: new Float32Array(MAX).fill(Infinity),
      life: new Float32Array(MAX).fill(1),
      seed: new Float32Array(MAX),
      next: 0,
      carry: 0,
    }
  }, [])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: NormalBlending,
        uniforms: {
          uColor: { value: new Color('#ffffff') },
          uOpacity: { value: 1 },
          uSize: { value: 1 },
          uPixelRatio: { value: 1 },
        },
        vertexShader: /* glsl */ `
          attribute float aAlpha;
          attribute float aSize;
          uniform float uSize;
          uniform float uPixelRatio;
          varying float vAlpha;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = aSize * uSize * uPixelRatio * (30.0 / -mv.z);
            vAlpha = aAlpha;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.1, d);
            if (vAlpha * a < 0.002) discard;
            gl_FragColor = vec4(uColor, a * vAlpha * uOpacity);
          }
        `,
      }),
    [],
  )

  const tmp = useMemo(() => ({ n: new Vector3(), view: new Vector3() }), [])

  useFrame((state, delta) => {
    const k = powderSettings
    const dt = Math.min(delta, 1 / 30)
    const u = material.uniforms
    u.uColor.value.set(k.color)
    u.uOpacity.value = k.opacity
    u.uSize.value = k.size
    u.uPixelRatio.value = state.gl.getPixelRatio()

    // Spin of the ball (rad/s around X) from the roll speed.
    const omega = speed.v * MathUtils.degToRad(rollSettings.dayAngle)

    // Emit.
    const strength = k.on ? MathUtils.clamp((speed.norm - k.threshold) / Math.max(1 - k.threshold, 0.01), 0, 1) : 0
    sim.carry += k.rate * Math.pow(strength, 1.5) * dt
    const view = tmp.view.copy(state.camera.position).normalize()
    while (sim.carry >= 1) {
      sim.carry -= 1
      const i = sim.next
      sim.next = (sim.next + 1) % MAX
      // A point near the silhouette (white powder doesn't read over the white ball, it does
      // against the sky), slightly on the camera side, mostly on the upper half.
      const n = tmp.n.randomDirection()
      n.addScaledVector(view, -n.dot(view)).normalize()
      if (n.y < -0.25) n.y = -n.y * 0.6
      n.addScaledVector(view, Math.random() * 0.35).normalize()
      const r = radius * 1.01
      sim.pos[i * 3] = n.x * r
      sim.pos[i * 3 + 1] = n.y * r
      sim.pos[i * 3 + 2] = n.z * r
      // Surface velocity of a ball spinning around X: ω × r = (0, -ω z, ω y),
      // plus a lift: the spin flings the powder up off the top of the ball.
      const pop = k.pop * (0.4 + Math.random() * 0.8)
      const lift = Math.abs(omega) * r * k.kick * 0.5 * Math.max(n.y, 0)
      sim.vel[i * 3] = n.x * pop + (Math.random() - 0.5) * 0.2
      sim.vel[i * 3 + 1] = -omega * n.z * r * k.kick + n.y * pop + lift + 0.15
      sim.vel[i * 3 + 2] = omega * n.y * r * k.kick + n.z * pop
      sim.age[i] = 0
      sim.life[i] = k.life * (0.6 + Math.random() * 0.8)
      sim.seed[i] = Math.random()
    }

    // Move and fade.
    const dragK = Math.exp(-k.drag * dt)
    for (let i = 0; i < MAX; i++) {
      const age = (sim.age[i] += dt)
      const t = age / sim.life[i]
      if (t >= 1) {
        sim.alpha[i] = 0
        continue
      }
      sim.vel[i * 3] *= dragK
      sim.vel[i * 3 + 1] = sim.vel[i * 3 + 1] * dragK - k.gravity * dt
      sim.vel[i * 3 + 2] *= dragK
      sim.pos[i * 3] += sim.vel[i * 3] * dt
      sim.pos[i * 3 + 1] += sim.vel[i * 3 + 1] * dt
      sim.pos[i * 3 + 2] += sim.vel[i * 3 + 2] * dt
      sim.alpha[i] = Math.min(1, t * 10) * Math.pow(1 - t, 1.5)
      sim.size[i] = (0.5 + sim.seed[i]) * (0.6 + t * 1.4) // puffs grow as they spread
    }
    const g = sim.geometry
    g.attributes.position.needsUpdate = true
    g.attributes.aAlpha.needsUpdate = true
    g.attributes.aSize.needsUpdate = true
  })

  // Portal: world space (not rolling with the ball), but still inside the snowball's context.
  return createPortal(<points geometry={sim.geometry} material={material} frustumCulled={false} renderOrder={5} />, scene)
}
