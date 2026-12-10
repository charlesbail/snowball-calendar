import { CanvasTexture, Color, LinearFilter, Vector2 } from 'three'
import { progress } from '../../state/roll'
import { speed, speedSettings } from '../../state/speed'

/**
 * The big day number (FigCraft comment: "Rubik extrabold, number of the day, overlay blend").
 *
 * It's drawn inside the background shader, so it really blends (overlay) with the gradient,
 * and the ball, gift and props cover it, like the mockup. The digits 0–9 are painted once
 * with Rubik 800 into a canvas atlas; the shader reads two digits from it.
 *
 * Roll: the whole number is one strip ("01" rolls up and out while "02" comes in from below),
 * so both digits always move together, scrubbed with the finger and the spring.
 * Fast scrolling stretches the number from its leading edge and smears a blur trail behind it
 * (see state/speed.ts).
 */

export const numberSettings = {
  on: true,
  color: '#ffffff',
  opacity: 1,
  /**
   * Digit height as a fraction of the screen height, and centre (0..1, y up), before the fisheye.
   * Measured at 420×912 with the default fisheye, these land on the mockup's 168 px digits
   * centred at y 228 px (of 912). Without fisheye: about 0.184 and 0.75.
   */
  height: 0.18,
  x: 0.5,
  y: 0.72,
  /** Letter spacing in em (mockup: -4 %). */
  spacing: -0.04,
  /** "01" (mockup) or "1". */
  pad: true,
}

if (import.meta.env.DEV) (window as unknown as { __number: typeof numberSettings }).__number = numberSettings

const FONT_PX = 256
const FONT = `800 ${FONT_PX}px Rubik`

/** Atlas geometry, in cell heights. */
const atlas = {
  /** Cell width / cell height. */
  aspect: 0.7,
  /** Digit (glyph) height / cell height. */
  glyph: 0.85,
  /** Digit advance / cell height (letter spacing not included). */
  advance: 0.7,
  /** One em / cell height, for the letter spacing. */
  em: 1.3,
}

function drawAtlas(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  ctx.font = FONT
  let advance = 0
  let asc = 0
  let desc = 0
  for (let d = 0; d < 10; d++) {
    const m = ctx.measureText(String(d))
    advance = Math.max(advance, m.width)
    asc = Math.max(asc, m.actualBoundingBoxAscent)
    desc = Math.max(desc, m.actualBoundingBoxDescent)
  }
  const glyphH = asc + desc
  // Room around each digit so the blur and odometer edges never bleed into the next cell.
  const cellH = Math.ceil(glyphH * 1.18)
  const cellW = Math.ceil(advance * 1.12)
  canvas.width = cellW * 10
  canvas.height = cellH
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.font = FONT // resizing the canvas resets the context
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const baseline = (cellH - glyphH) / 2 + asc
  for (let d = 0; d < 10; d++) ctx.fillText(String(d), d * cellW + cellW / 2, baseline)

  atlas.aspect = cellW / cellH
  atlas.glyph = glyphH / cellH
  atlas.advance = advance / cellH
  atlas.em = FONT_PX / cellH
}

let texture: CanvasTexture | null = null

/** The digit atlas. Redrawn once Rubik 800 has loaded. */
function digitTexture() {
  if (texture) return texture
  const canvas = document.createElement('canvas')
  drawAtlas(canvas) // fallback font for the first frames
  texture = new CanvasTexture(canvas)
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = false
  document.fonts
    .load(FONT)
    .then(() => {
      drawAtlas(canvas)
      texture!.dispose() // the canvas size may have changed: re-upload from scratch
      texture!.needsUpdate = true
    })
    .catch(() => {})
  return texture
}

export const numberUniforms = {
  uDigits: { value: null as CanvasTexture | null },
  uNumOn: { value: 1 },
  uNumColor: { value: new Color('#ffffff') },
  uNumOpacity: { value: 1 },
  uNumCenter: { value: new Vector2(0.5, 0.75) },
  /** Cell height as a fraction of the screen height. */
  uNumCellH: { value: 0.2 },
  /** x: cell aspect (w / h), y: digit pitch in cell heights. */
  uNumCell: { value: new Vector2(0.7, 0.7) },
  /** Continuous day number: 1 at day 1, 1.5 halfway to day 2 … */
  uNumValue: { value: 1 },
  /** 1: "01", 0: "1" (numbers below 10 drop the tens digit and centre the units). */
  uNumPad: { value: 1 },
  uNumStretch: { value: 0 },
  uNumBlur: { value: 0 },
  /** Roll direction: 1 = numbers move up (later days), -1 = down. Sets the leading edge. */
  uNumDir: { value: 1 },
  /** 0 at rest (crisp odometer slot), 1 at full speed (slot edge becomes a long fade, no cut lines). */
  uNumOpen: { value: 0 },
}

/** Called every frame by the background. */
export function updateNumberUniforms() {
  const u = numberUniforms
  const s = numberSettings
  u.uDigits.value = digitTexture()
  u.uNumOn.value = s.on ? 1 : 0
  u.uNumColor.value.set(s.color)
  u.uNumOpacity.value = s.opacity
  u.uNumCenter.value.set(s.x, s.y)
  u.uNumCellH.value = s.height / atlas.glyph
  u.uNumCell.value.set(atlas.aspect, atlas.advance + s.spacing * atlas.em)

  u.uNumValue.value = Math.max(0, progress.get() + 1)
  u.uNumPad.value = s.pad ? 1 : 0

  u.uNumStretch.value = speedSettings.stretch * speed.norm
  u.uNumBlur.value = speedSettings.blur * speed.norm
  // Squared: the slot stays crisp at low speed (no slivers of the neighbours), and only turns
  // into a long fade when the blur is strong enough to hide the edges.
  u.uNumOpen.value = speed.norm * speed.norm
  // Keep the last direction when stopped (the effects are 0 then anyway).
  if (speed.v !== 0) u.uNumDir.value = speed.v > 0 ? 1 : -1
}

/** GLSL: uniforms and `vec3 applyDayNumber(vec3 linearColor, vec2 uv, vec2 res)`. */
export const numberGLSL = /* glsl */ `
uniform sampler2D uDigits;
uniform float uNumOn;
uniform vec3 uNumColor;
uniform float uNumOpacity;
uniform vec2 uNumCenter;
uniform float uNumCellH;
uniform vec2 uNumCell;
uniform float uNumValue;
uniform float uNumPad;
uniform float uNumStretch;
uniform float uNumBlur;
uniform float uNumDir;
uniform float uNumOpen;

// Coverage of digit d at q (cell units, centred, y up).
float numCell(vec2 q, float d) {
  if (abs(q.y) > 0.5 || abs(q.x) > uNumCell.x * 0.5) return 0.0;
  vec2 uv = vec2((d + q.x / uNumCell.x + 0.5) / 10.0, q.y + 0.5);
  return texture2D(uDigits, uv).a;
}

// The whole number n (two digits, or one centred digit below 10 without padding).
float numWhole(vec2 q, float n) {
  float tensOn = (uNumPad > 0.5 || n >= 10.0) ? 1.0 : 0.0;
  float shift = uNumCell.y * 0.5 * tensOn;
  float tens = numCell(q + vec2(shift, 0.0), floor(n / 10.0)) * tensOn;
  float units = numCell(q - vec2(shift, 0.0), mod(n, 10.0));
  return max(tens, units);
}

// The strip: number n rolls up and out while n + 1 comes in from below. Number n + k is
// centred at y = f - k (one cell apart), so the neighbours above and below show when the slot opens.
float numCoverage(vec2 q) {
  float n = floor(uNumValue);
  float f = uNumValue - n;
  float a = 0.0;
  for (int i = -1; i <= 2; i++) {
    float k = float(i);
    // The extra neighbours (k = -1, 2) only show real days (1..24).
    bool real = (i == 0 || i == 1) || (n + k >= 1.0 && n + k <= 24.0);
    if (real) a += numWhole(vec2(q.x, q.y - f + k), n + k);
  }
  // Soft window, like the slot of an odometer. With speed its edge turns into a long fade,
  // so the stretched, smeared reel streaks past without hard cut lines.
  float slot = mix(0.44, 0.6, uNumOpen);
  return a * (1.0 - smoothstep(slot, slot + 0.14 + 0.55 * uNumOpen, abs(q.y)));
}

vec3 numToSRGB(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
vec3 numToLinear(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }

vec3 applyDayNumber(vec3 col, vec2 uv, vec2 res) {
  if (uNumOn < 0.5) return col;
  float cellPx = uNumCellH * res.y;
  vec2 q = (uv - uNumCenter) * res / cellPx;
  if (abs(q.x) > 2.0 || abs(q.y) > 5.0) return col;
  // Speed: stretch from the leading edge (top when the numbers move up), so the number grows
  // backwards, against the motion.
  float lead = 0.5 * uNumDir;
  q.y = lead + (q.y - lead) / (1.0 + uNumStretch);
  float a = 0.0;
  if (uNumBlur > 0.001) {
    // One-sided blur: a trail behind the motion that fades out (sample towards the leading side).
    // A little noise on the sample positions turns the ghost steps into a smooth trail.
    float jitter = fract(sin(dot(uv * res, vec2(12.9898, 78.233))) * 43758.5453);
    float wsum = 0.0;
    for (int i = 0; i < 16; i++) {
      float t = (float(i) + jitter) / 16.0;
      float w = 1.0 - 0.85 * t;
      a += numCoverage(q + vec2(0.0, uNumDir * t * uNumBlur)) * w;
      wsum += w;
    }
    a /= wsum;
  } else {
    a = numCoverage(q);
  }
  // Overlay blend, done in sRGB like a design tool.
  vec3 base = numToSRGB(col);
  vec3 o = mix(2.0 * base * uNumColor, 1.0 - 2.0 * (1.0 - base) * (1.0 - uNumColor), step(0.5, base));
  return mix(col, numToLinear(o), clamp(a, 0.0, 1.0) * uNumOpacity);
}
`
