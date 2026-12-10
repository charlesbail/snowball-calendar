import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Effect, EffectAttribute } from 'postprocessing'
import { Uniform } from 'three'
import { speedFeel, speedFeelSettings, speedFeelTuning } from '../../state/speedFeel'

/**
 * Speed feel, screen part: the top and bottom of the screen smear along the roll (vertical blur)
 * and split into a light red/blue fringe, both growing with the roll. The middle (ball, day
 * number) stays sharp. One pass; at rest it just passes the image through.
 *
 * It samples the pass input, which may not yet hold the effects merged before it in the same
 * pass (bloom), so it adds only the difference (blurred - sharp) to the incoming colour.
 */
const fragment = /* glsl */ `
  uniform float uBlur;
  uniform float uFringe;

  float edgeMask(vec2 uv) {
    // 0 in the middle band, 1 at the top and bottom edges.
    return smoothstep(0.45, 1.0, abs(uv.y - 0.5) * 2.0);
  }

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    float m = edgeMask(uv);
    if (m <= 0.0 || (uBlur <= 0.0 && uFringe <= 0.0)) {
      outputColor = inputColor;
      return;
    }
    vec3 sharp = texture2D(inputBuffer, uv).rgb;
    vec3 add = vec3(0.0);

    if (uBlur > 0.0) {
      float len = uBlur * m;
      // Per-pixel jitter of the taps (interleaved gradient noise), so small bright flakes
      // smear into a line instead of a row of beads.
      float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
      vec3 sum = vec3(0.0);
      float wsum = 0.0;
      for (int i = -8; i <= 8; i++) {
        float t = clamp((float(i) + jitter) / 8.0, -1.0, 1.0);
        float w = 1.0 - abs(t) * 0.6;
        sum += texture2D(inputBuffer, uv + vec2(0.0, t * len)).rgb * w;
        wsum += w;
      }
      add += sum / wsum - sharp;
    }

    if (uFringe > 0.0) {
      vec2 dir = uv - 0.5;
      vec2 off = dir * uFringe * m * 2.0 / max(length(dir), 1e-3);
      float r = texture2D(inputBuffer, uv + off).r;
      float b = texture2D(inputBuffer, uv - off).b;
      add += vec3(r - sharp.r, 0.0, b - sharp.b);
    }

    outputColor = vec4(inputColor.rgb + add, inputColor.a);
  }
`

class SpeedFxEffect extends Effect {
  constructor() {
    super('SpeedFxEffect', fragment, {
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, Uniform>([
        ['uBlur', new Uniform(0)],
        ['uFringe', new Uniform(0)],
      ]),
    })
  }
}

export function SpeedFx() {
  const effect = useMemo(() => new SpeedFxEffect(), [])
  useEffect(() => () => effect.dispose(), [effect])

  useFrame(() => {
    const s = speedFeelSettings
    const t = speedFeelTuning
    const k = speedFeel.drive * s.amount
    effect.uniforms.get('uBlur')!.value = s.edgeBlur ? k * t.blur : 0
    // The fringe only shows towards top speed.
    effect.uniforms.get('uFringe')!.value = s.fringe ? Math.max(0, speedFeel.drive - 0.3) / 0.7 * s.amount * t.fringe : 0
  })

  return <primitive object={effect} dispose={null} />
}
