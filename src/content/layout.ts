import { GIFTS, PROPS, type ModelInfo, type PropInfo, type PropKind } from '../assets/catalog'
import { mulberry32, pickWeighted, range } from '../utils/random'
import { FINALE_DAY } from './days'

/**
 * Everything that makes one day look different: the gift variant and the props around it.
 * Pure functions of (day, settings), so a seed always gives the same calendar.
 */

// ---------------------------------------------------------------- gifts

export interface GiftPart {
  model: ModelInfo
  /** Hue rotation in radians applied to the atlas colours. */
  hue: number
  /** Target width in world units. */
  width: number
  /** Offset from the day's top point, in world units (x sideways, z along the roll). */
  offset: [number, number]
  yaw: number
  /** Small tilt (radians), so stacked gifts lean. */
  tilt: number
}

export interface GiftVariant {
  parts: GiftPart[]
  /** Overall size multiplier (finale day is bigger). */
  scale: number
}

/** Model order: neighbours never share a model. Indices into GIFTS. */
const GIFT_ORDER = [0, 4, 2, 5, 1, 3]
const GOLDEN = 2.399963 // golden angle in radians: spreads hues evenly

/** Mockup: the gift is about half the sphere's width. Packs are clusters, so a bit wider. */
const giftWidth = (m: ModelInfo, size: number) => (m.size[0] > 1 ? 1.0 : 0.72) * size

export function giftVariant(day: number, giftSize: number): GiftVariant {
  const rng = mulberry32(1000 + day * 7919)
  const main = GIFTS[GIFT_ORDER[day % GIFT_ORDER.length]]
  const hue = (day * GOLDEN) % (Math.PI * 2)
  const parts: GiftPart[] = [
    { model: main, hue, width: giftWidth(main, giftSize), offset: [0, 0], yaw: range(rng, -0.6, 0.6) - 0.4, tilt: 0 },
  ]

  // Every third day a small companion gift leans next to the main one.
  const single = main.size[0] < 1
  if (day % 3 === 2 && single) {
    const small = GIFTS[(GIFT_ORDER[(day + 2) % GIFT_ORDER.length] % 4)] // one of the 4 single gifts
    const side = rng() < 0.5 ? -1 : 1
    parts.push({
      model: small,
      hue: hue + Math.PI * 0.6,
      width: giftWidth(small, giftSize) * 0.55,
      offset: [side * 0.36 * giftSize, 0.12 * giftSize],
      yaw: range(rng, -1, 1),
      tilt: side * -0.18,
    })
  }

  const finale = day === FINALE_DAY - 1
  if (finale) {
    // Finale: a big pack with two single gifts around it.
    parts[0] = { ...parts[0], model: GIFTS[5], width: giftWidth(GIFTS[5], giftSize) }
    parts.push(
      { model: GIFTS[0], hue: hue + 2.1, width: 0.34 * giftSize, offset: [-0.62 * giftSize, 0.42 * giftSize], yaw: 0.6, tilt: 0.12 },
      { model: GIFTS[3], hue: hue + 4.2, width: 0.3 * giftSize, offset: [0.6 * giftSize, 0.45 * giftSize], yaw: -0.4, tilt: -0.1 },
    )
  }

  return { parts, scale: finale ? 1.2 : range(rng, 0.92, 1.08) }
}

// ---------------------------------------------------------------- props

export interface PropPlacement {
  prop: PropInfo
  /** Angle along the roll direction from the day's top point (radians, about X). */
  along: number
  /** Angle sideways (radians, about Z). */
  side: number
  yaw: number
  scale: number
}

export interface LayoutSettings {
  seed: number
  propCount: number
  /** Typical prop size (max dimension, world units). */
  propSize: number
  /** Sideways spread, degrees each side. */
  spread: number
  /** Spread along the roll, as a fraction of the day angle (each side). */
  alongSpan: number
  /** Clear zone around the gift (radians). */
  giftClear: number
  dayAngle: number
}

const KIND_WEIGHT: Record<PropKind, number> = {
  tree: 3,
  snowman: 1.4,
  animal: 1.2,
  sled: 0.9,
  ski: 0.9,
  sign: 0.8,
  fence: 0.8,
  furniture: 1,
  rock: 1.4,
  ice: 1,
  deco: 0.6,
}

/** Size factor per kind, on top of propSize. Trees are tallest, decorations tiny. */
const KIND_SIZE: Record<PropKind, number> = {
  tree: 1.55,
  snowman: 0.95,
  animal: 0.85,
  sled: 0.95,
  ski: 0.9,
  sign: 0.95,
  fence: 1.25,
  furniture: 0.95,
  rock: 0.8,
  ice: 1.05,
  deco: 0.6,
}

export function layoutProps(day: number, s: LayoutSettings): PropPlacement[] {
  const rng = mulberry32(s.seed * 1013 + day * 104729)
  const alongMax = ((s.dayAngle * s.alongSpan) * Math.PI) / 180
  const sideMax = (s.spread * Math.PI) / 180
  const placed: (PropPlacement & { r: number })[] = []
  const used = new Set<string>()

  let attempts = 0
  while (placed.length < s.propCount && attempts < s.propCount * 40) {
    attempts++
    const prop = pickWeighted(rng, PROPS, (p) => KIND_WEIGHT[p.kind] * (used.has(p.slug) ? 0.1 : 1))
    if (used.has(prop.slug) && rng() < 0.7) continue
    const target = s.propSize * KIND_SIZE[prop.kind] * range(rng, 0.85, 1.15)
    const scale = target / Math.max(...prop.size)
    // Footprint radius in radians on a unit sphere (good enough for spacing).
    const r = (Math.max(prop.size[0], prop.size[2]) * scale) / 2
    const along = range(rng, -alongMax, alongMax)
    const side = range(rng, -sideMax, sideMax)

    // Keep clear of the gift and of other props.
    if (Math.hypot(along, side) < s.giftClear + r * 0.6) continue
    if (placed.some((q) => Math.hypot(q.along - along, q.side - side) < (q.r + r) * 0.9)) continue

    used.add(prop.slug)
    placed.push({ prop, along, side, yaw: range(rng, 0, Math.PI * 2), scale, r })
  }
  return placed
}
