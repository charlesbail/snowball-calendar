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
 * Odometer: each digit has a continuous position (units = day mod 10, tens rolls only while
 * the units go 9 → 0), so the digits roll with the finger and the spring, in the scroll direction.
 * Fast scrolling stretches and blurs the number (see state/speed.ts).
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
  /** Odometer positions: x tens, y units. */
  uNumRoll: { value: new Vector2(0, 1) },
  /** Tens digit visibility (0 when not padded and below 10) — the units slide to the centre. */
  uNumTens: { value: 1 },
  uNumStretch: { value: 0 },
  uNumBlur: { value: 0 },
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

  // Day number, continuous: 1 at day 1, 1.5 halfway to day 2 …
  const v = Math.max(0, progress.get() + 1)
  const units = v % 10
  const tens = Math.floor(v / 10) + Math.max(0, units - 9)
  u.uNumRoll.value.set(tens, units)
  u.uNumTens.value = s.pad ? 1 : Math.min(1, tens)

  u.uNumStretch.value = speedSettings.stretch * speed.norm
  u.uNumBlur.value = speedSettings.blur * speed.norm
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
uniform vec2 uNumRoll;
uniform float uNumTens;
uniform float uNumStretch;
uniform float uNumBlur;

// Coverage of digit d at q (cell units, centred, y up).
float numCell(vec2 q, float d) {
  if (abs(q.y) > 0.5 || abs(q.x) > uNumCell.x * 0.5) return 0.0;
  vec2 uv = vec2((d + q.x / uNumCell.x + 0.5) / 10.0, q.y + 0.5);
  return texture2D(uDigits, uv).a;
}

// One odometer wheel at position pos: the digit rolls up, the next one comes from below.
float numWheel(vec2 q, float pos) {
  float d0 = mod(floor(pos), 10.0);
  float f = fract(pos);
  float a = numCell(vec2(q.x, q.y - f), d0) + numCell(vec2(q.x, q.y - f + 1.0), mod(d0 + 1.0, 10.0));
  // Soft window, like the slot of an odometer.
  return a * (1.0 - smoothstep(0.44, 0.58, abs(q.y)));
}

float numCoverage(vec2 q) {
  float pitch = uNumCell.y;
  // Without padding, the units slide to the centre as the tens digit fades out.
  float shift = pitch * 0.5 * uNumTens;
  float tens = numWheel(q + vec2(shift, 0.0), uNumRoll.x) * uNumTens;
  float units = numWheel(q - vec2(shift, 0.0), uNumRoll.y);
  return max(tens, units);
}

vec3 numToSRGB(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
vec3 numToLinear(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }

vec3 applyDayNumber(vec3 col, vec2 uv, vec2 res) {
  if (uNumOn < 0.5) return col;
  float cellPx = uNumCellH * res.y;
  vec2 q = (uv - uNumCenter) * res / cellPx;
  if (abs(q.x) > 2.0 || abs(q.y) > 1.5) return col;
  // Speed: taller, and blurred along the roll.
  q.y /= 1.0 + uNumStretch;
  float a = 0.0;
  if (uNumBlur > 0.001) {
    for (int i = 0; i < 9; i++) {
      float t = float(i) / 8.0 - 0.5;
      a += numCoverage(q + vec2(0.0, t * uNumBlur)) * (1.0 - abs(t));
    }
    a /= 6.5; // sum of the tent weights
  } else {
    a = numCoverage(q);
  }
  // Overlay blend, done in sRGB like a design tool.
  vec3 base = numToSRGB(col);
  vec3 o = mix(2.0 * base * uNumColor, 1.0 - 2.0 * (1.0 - base) * (1.0 - uNumColor), step(0.5, base));
  return mix(col, numToLinear(o), clamp(a, 0.0, 1.0) * uNumOpacity);
}
`
