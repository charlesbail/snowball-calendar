import { useMemo } from 'react'
import { AdditiveBlending, BackSide, Color, ShaderMaterial } from 'three'

/**
 * A soft cold halo around the snowball (like the planet references):
 * a slightly bigger back-facing sphere whose glow fades towards the outside.
 */
export function Atmosphere({
  radius,
  color,
  intensity,
  power,
}: {
  radius: number
  color: string
  intensity: number
  power: number
}) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: BackSide,
        blending: AdditiveBlending,
        toneMapped: false,
        uniforms: {
          uColor: { value: new Color() },
          uIntensity: { value: 1 },
          uPower: { value: 3 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vNormalV;
          varying vec3 vViewDir;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormalV = normalize(normalMatrix * normal);
            vViewDir = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uIntensity;
          uniform float uPower;
          varying vec3 vNormalV;
          varying vec3 vViewDir;
          void main() {
            // Back faces: the normal points away; strongest near the silhouette of the ball.
            float d = clamp(dot(-vNormalV, vViewDir), 0.0, 1.0);
            float glow = pow(d, uPower) * uIntensity;
            gl_FragColor = vec4(uColor * glow, glow);
          }
        `,
      }),
    [],
  )
  material.uniforms.uColor.value.set(color)
  material.uniforms.uIntensity.value = intensity
  material.uniforms.uPower.value = power

  return (
    <mesh material={material} renderOrder={-1}>
      <sphereGeometry args={[radius, 64, 48]} />
    </mesh>
  )
}
