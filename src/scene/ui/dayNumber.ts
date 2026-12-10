import { CanvasTexture, Color, LinearFilter, Vector2 } from 'three'
import { progress } from '../../state/roll'
import { speed } from '../../state/speed'

/**
 * The big day number (FigCraft comment: "Rubik extrabold, number of the day, overlay blend").
 *
 * It's drawn inside the background shader, so it really blends (overlay) with the gradient,
 * and the ball, gift and props cover it, like the mockup. The digits 0–9 are painted once
 * with Rubik 800 into a canvas atlas; the shader reads two digits from it.
 *
 * Roll: the whole number is one strip ("01" rolls up and out while "02" comes in from below),
 * so both digits always move together, scrubbed with the finger and the spring. The numbers
 * sit `numberFx.gap` digit-heights apart, so at rest the neighbours are off-screen; the window
 * only has a bottom edge (behind the ball), and the outgoing number flies up and fades just
 * before the top of the screen.
 *
 * Rolling smears the number like a cartoon: it stretches from its leading edge (the tail more
 * than the head when `taper` is on), gets thinner (`squash`), and springs back with a wobble
 * when the ball stops. Optional: streaks with rounded drip tips in the tail, echoes, a smooth blur trail.
 *
 * The stretch has two parts: how far the ball is between two days (`roll`, so even a slow drag
 * stretches it: fast rise, hold, fade as the next day settles) plus the scroll speed (`stretch`,
 * the extra smear when flicking or skipping days). Style `tail`: the number keeps its shape and
 * only a fading trail grows behind it.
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

/** The day number's motion: smear, squash, wobble and the open window. */
export const numberFx = {
  /** 'stretch': the number itself gets taller. 'tail': it keeps its shape, a trail grows behind. */
  style: 'stretch' as 'stretch' | 'tail',
  /** Stretch from the position between two days, even when dragging slowly (1 = twice as tall). */
  roll: 1.4,
  /** Fraction of the way to the next day over which the roll stretch builds up… */
  rollRise: 0.2,
  /** …and over which it fades as the next day settles. */
  rollFall: 0.2,
  /** Extra stretch from the scroll speed, on top (1 = one more number height at very high speed). */
  stretch: 1,
  /** Cap on the total stretch. */
  maxStretch: 2.6,
  /** Tail style: opacity of the trail at its start (it fades to 0 at its end). */
  tailOpacity: 0.55,
  /**
   * Speed response (days per second): the effect follows 1 - e^(-speed / response), so it reacts
   * strongly to a calm swipe and levels off. 4: a calm one-day swipe (~2.5 days/s) ≈ 1.45× tall.
   */
  response: 4,
  /** Thinner when stretched: width = height^-squash (1 = keeps its area). */
  squash: 0.8,
  /** The tail stretches more than the head, which stays crisp. */
  taper: true,
  /** The tail breaks into ragged vertical streaks. */
  streaks: false,
  streakAmount: 0.7,
  /** Number of streak columns across the number cell (fewer = wider drips). */
  streakCount: 14,
  /**
   * Drip tips: 0 = flat square ends (the old staircase), 1 = each streak ends in a half-circle,
   * so its edges pull in by half a column. The last bit of each streak also fades out.
   */
  streakRound: 0.6,
  /** Faded copies trailing behind. */
  echoes: false,
  /** Gap between echoes, as a fraction of the stretch. */
  echoGap: 0.35,
  /** Smooth blur trail behind the motion. */
  blur: false,
  /** Blur trail length at high speed, in digit heights. */
  blurLength: 0.3,
  /** Distance between consecutive numbers on the strip, in digit cells. */
  gap: 2,
  /**
   * The number above the centre (the one leaving when rolling forward) runs ahead of the finger:
   * its way out follows 1 - (1 - t)^(1 + ahead). 0 = moves with the finger, 1 = twice as fast at
   * the start. Rolling back, the same number drops in late and lands quickly.
   */
  ahead: 1,
  /** The outgoing number fades over this last fraction of the screen height. */
  topFade: 0.12,
  /** Stretch spring: low damping = squash and wobble when the ball stops. */
  stiffness: 180,
  damping: 11,
}

if (import.meta.env.DEV)
  (window as unknown as { __number: unknown }).__number = { numberSettings, numberFx, stretchState: () => stretchState }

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
  /** Current stretch (spring): > 0 taller, < 0 squashed shorter while it wobbles back. */
  uNumStretch: { value: 0 },
  uNumBlur: { value: 0 },
  uNumSquash: { value: 0.8 },
  uNumTaper: { value: 1 },
  uNumStreak: { value: 0 },
  uNumStreakCount: { value: 14 },
  uNumStreakRound: { value: 0.6 },
  uNumEcho: { value: 0 },
  uNumEchoGap: { value: 0.35 },
  uNumGap: { value: 2 },
  uNumAhead: { value: 1 },
  uNumTopFade: { value: 0.12 },
  /** 1 = tail style (crisp number + fading trail), 0 = the number itself stretches. */
  uNumTail: { value: 0 },
  uNumTailOpacity: { value: 0.55 },
  /** Roll direction: 1 = numbers move up (later days), -1 = down. Sets the leading edge. */
  uNumDir: { value: 1 },
  /** 0 at rest (crisp bottom edge), 1 at high speed (the edge becomes a long fade, no cut line). */
  uNumOpen: { value: 0 },
}

const stretchState = { x: 0, vel: 0, last: 0 }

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

  // Ease-out response: strong at a calm swipe, levelling off when flicking.
  const fx = numberFx
  const amount = 1 - Math.exp(-Math.abs(speed.v) / Math.max(fx.response, 0.05))
  // Position between two days: fast rise, hold, fade as the next day settles.
  const f = u.uNumValue.value - Math.floor(u.uNumValue.value)
  const smooth = (e: number, x: number) => {
    const t = Math.min(Math.max(x / Math.max(e, 0.001), 0), 1)
    return t * t * (3 - 2 * t)
  }
  const between = smooth(fx.rollRise, f) * smooth(fx.rollFall, 1 - f)
  const target = Math.min(fx.roll * between + fx.stretch * amount, fx.maxStretch)
  // The stretch follows on a spring, so it overshoots into a quick squash when the ball stops.
  const st = stretchState
  const now = performance.now()
  const dt = st.last ? Math.min((now - st.last) / 1000, 1 / 30) : 0
  st.last = now
  st.vel += (fx.stiffness * (target - st.x) - fx.damping * st.vel) * dt
  st.x = Math.max(st.x + st.vel * dt, -0.35)
  u.uNumStretch.value = st.x
  u.uNumBlur.value = fx.blur ? fx.blurLength * amount : 0
  u.uNumSquash.value = fx.squash
  u.uNumTaper.value = fx.taper ? 1 : 0
  u.uNumStreak.value = fx.streaks ? fx.streakAmount : 0
  u.uNumStreakCount.value = Math.max(Math.round(fx.streakCount), 1)
  u.uNumStreakRound.value = Math.min(Math.max(fx.streakRound, 0), 1)
  u.uNumEcho.value = fx.echoes ? 1 : 0
  u.uNumEchoGap.value = fx.echoGap
  u.uNumGap.value = Math.max(fx.gap, 1)
  u.uNumAhead.value = Math.max(fx.ahead, 0)
  u.uNumTopFade.value = Math.max(fx.topFade, 0.001)
  u.uNumTail.value = fx.style === 'tail' ? 1 : 0
  u.uNumTailOpacity.value = fx.tailOpacity
  // The bottom edge opens with the stretch too, so a slow drag's tail runs on behind the ball.
  u.uNumOpen.value = Math.max(amount, fx.roll > 0 ? between : 0)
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
uniform float uNumSquash;
uniform float uNumTaper;
uniform float uNumStreak;
uniform float uNumStreakCount;
uniform float uNumStreakRound;
uniform float uNumEcho;
uniform float uNumEchoGap;
uniform float uNumGap;
uniform float uNumAhead;
uniform float uNumTopFade;
uniform float uNumTail;
uniform float uNumTailOpacity;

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

// One number n, with q relative to its centre (cell units), smeared by the stretch s:
// taller from its leading edge (top when moving up), the tail more than the head with the taper,
// thinner with the squash, and in the tail it breaks into streaks with rounded, soft drip tips.
// Distance from the leading edge to the bottom of the digits, in cell heights (glyph = 0.85).
const float NUM_GLYPH_END = 0.925;
float numSmeared(vec2 q, float n, float s, float squash) {
  float tall = max(1.0 + s, 0.2);
  q.x *= pow(tall, squash);
  float lead = 0.5 * uNumDir;
  float d = (lead - q.y) * uNumDir; // distance behind the leading edge
  float sc = s;
  float tip = 1.0;
  if (uNumStreak > 0.0 && s > 0.0) {
    float cx = q.x * uNumStreakCount;
    float h = fract(sin(floor(cx) * 91.17 + 3.1) * 43758.5453);
    sc = s * max(1.0 + uNumStreak * (h - 0.5) * 1.6, 0.0);
    // Drip tip: across its column the streak's end follows a half-circle (radius half a column),
    // so its edges end up to half a column shorter than its middle. Grows in with the stretch,
    // so a resting number is never notched. ~0.8: how far the end moves per unit of stretch.
    float w = 1.0 / uNumStreakCount;
    float c = fract(cx) * 2.0 - 1.0;
    float arc = 1.0 - sqrt(max(1.0 - c * c, 0.0)); // 0 in the middle, 1 at the column edges
    float grow = min(s / 0.3, 1.0);
    sc = max(sc - uNumStreakRound * 0.5 * w * arc * grow / 0.8, 0.0);
    // Soft tip: fade over the last 0.6 column of the streak (never into the digit itself).
    // Longer fades wash out the round shape.
    float e = NUM_GLYPH_END;
    float end = mix((1.0 + sc) * e, e + sc * e * e, uNumTaper);
    if (end > e + 0.001) tip = 1.0 - smoothstep(max(end - 0.6 * w * grow, e), end, d);
  }
  float even = d / max(1.0 + sc, 0.2);
  // Taper: output distance = ds + sc * ds² (head unstretched, tail 1 + 2sc), inverted for ds.
  float taper = sc > 0.001 ? (sqrt(1.0 + 4.0 * sc * max(d, 0.0)) - 1.0) / (2.0 * sc) : even;
  float ds = d > 0.0 ? mix(even, taper, uNumTaper) : d / tall;
  return numWhole(vec2(q.x, lead - uNumDir * ds), n) * tip;
}

// The strip: number n rolls up and out while n + 1 comes in from below. Number n + k is centred
// at y = (f - k) × gap, so at rest the neighbours are off-screen.
float numCoverage(vec2 q) {
  float n = floor(uNumValue);
  float f = uNumValue - n;
  float a = 0.0;
  for (int i = -1; i <= 2; i++) {
    float k = float(i);
    // Only real days (1..24): pulling past day 1 or day 24 never shows "00" or "25".
    if (n + k < 1.0 || n + k > 24.0) continue;
    // t: 0 = centred, 1 = one step up. Above the centre the way out is eased, so the leaving
    // number runs ahead of the finger (continuous at 0 and 1, so skipping days is unchanged).
    float t = f - k;
    if (t > 0.0 && t < 1.0) t = 1.0 - pow(1.0 - t, 1.0 + uNumAhead);
    vec2 p = vec2(q.x, q.y - t * uNumGap);
    if (uNumTail > 0.5) {
      // Tail style: the number stays crisp; behind it a trail of the same strokes (no squash),
      // fading from the number's trailing edge to the end of the stretch.
      float s = max(uNumStretch, 0.0);
      float behind = (0.5 * uNumDir - p.y) * uNumDir - 1.0; // 0 at the trailing edge
      float fade = 1.0 - smoothstep(0.0, max(s * (1.0 + s * uNumTaper), 0.01), behind);
      float trail = numSmeared(p, n + k, s, 0.0) * uNumTailOpacity * fade;
      a += max(numSmeared(p, n + k, min(uNumStretch, 0.0), uNumSquash), trail);
    } else {
      a += numSmeared(p, n + k, uNumStretch, uNumSquash);
    }
  }
  // Bottom edge only (behind the ball): crisp at rest, a long fade at speed.
  float slot = mix(0.44, 0.6, uNumOpen);
  a *= 1.0 - smoothstep(slot, slot + 0.14 + 0.55 * uNumOpen, -q.y);
  // Top: no cut, the number fades out just before the top of the screen.
  float screenY = uNumCenter.y + q.y * uNumCellH;
  a *= 1.0 - smoothstep(1.0 - uNumTopFade, 1.0, screenY);
  return a;
}

vec3 numToSRGB(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
vec3 numToLinear(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }

vec3 applyDayNumber(vec3 col, vec2 uv, vec2 res) {
  if (uNumOn < 0.5) return col;
  float cellPx = uNumCellH * res.y;
  vec2 q = (uv - uNumCenter) * res / cellPx;
  if (abs(q.x) > 2.0 || abs(q.y) > 8.0) return col;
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
  if (uNumEcho > 0.5 && uNumStretch > 0.01) {
    // Echoes: fading copies behind the motion.
    float echoStep = uNumEchoGap * uNumStretch;
    a = max(a, numCoverage(q + vec2(0.0, uNumDir * echoStep)) * 0.5);
    a = max(a, numCoverage(q + vec2(0.0, uNumDir * echoStep * 2.0)) * 0.28);
    a = max(a, numCoverage(q + vec2(0.0, uNumDir * echoStep * 3.0)) * 0.13);
  }
  // Overlay blend, done in sRGB like a design tool.
  vec3 base = numToSRGB(col);
  vec3 o = mix(2.0 * base * uNumColor, 1.0 - 2.0 * (1.0 - base) * (1.0 - uNumColor), step(0.5, base));
  return mix(col, numToLinear(o), clamp(a, 0.0, 1.0) * uNumOpacity);
}
`
