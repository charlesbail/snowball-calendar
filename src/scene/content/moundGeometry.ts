import { BufferAttribute, BufferGeometry } from 'three'

/**
 * A round snow mound that hugs the ball: its base follows the sphere's curve (tucked a little
 * under the snow at the rim so it never floats), and one morph target lifts it into a smooth
 * bump. The morph influence is the mound height in world units, so one geometry serves
 * every height. Built in the item's surface frame: y = surface normal, origin = item base.
 */

const RINGS = 14
const SEGMENTS = 40
const cache = new Map<string, BufferGeometry>()

/** Bump shape from centre (u = 0) to rim (u = 1): flat-ish top, soft edge. */
const profile = (u: number) => (1 - u * u) ** 2

export function moundGeometry(ballRadius: number, moundRadius: number): BufferGeometry {
  const key = `${ballRadius.toFixed(3)}:${moundRadius.toFixed(3)}`
  const hit = cache.get(key)
  if (hit) return hit

  const R = ballRadius
  const count = 1 + RINGS * SEGMENTS
  const base = new Float32Array(count * 3)
  const lifted = new Float32Array(count * 3)

  const put = (i: number, x: number, z: number, u: number) => {
    const r = Math.hypot(x, z)
    // Sphere surface relative to the item base (which sits 0.008 under the ideal surface),
    // pushed under the snow towards the rim so lumps in the ball don't show a floating edge.
    const y = Math.sqrt(Math.max(R * R - r * r, 0)) - R + 0.004 - 0.045 * u * u
    base.set([x, y, z], i * 3)
    lifted.set([x, y + profile(u), z], i * 3) // +1 unit of height at full influence
  }

  put(0, 0, 0, 0)
  for (let ring = 1; ring <= RINGS; ring++) {
    const u = ring / RINGS
    for (let s = 0; s < SEGMENTS; s++) {
      const a = (s / SEGMENTS) * Math.PI * 2
      put(1 + (ring - 1) * SEGMENTS + s, Math.cos(a) * u * moundRadius, Math.sin(a) * u * moundRadius, u)
    }
  }

  const index: number[] = []
  for (let s = 0; s < SEGMENTS; s++) index.push(0, 1 + ((s + 1) % SEGMENTS), 1 + s)
  for (let ring = 1; ring < RINGS; ring++) {
    const a0 = 1 + (ring - 1) * SEGMENTS
    const b0 = 1 + ring * SEGMENTS
    for (let s = 0; s < SEGMENTS; s++) {
      const s1 = (s + 1) % SEGMENTS
      index.push(a0 + s, a0 + s1, b0 + s, a0 + s1, b0 + s1, b0 + s)
    }
  }

  const geo = new BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position', new BufferAttribute(base, 3))
  geo.computeVertexNormals()

  // Morph target: three adds (target - base) × influence. Normals are blended the same way.
  const top = new BufferGeometry()
  top.setIndex(index)
  top.setAttribute('position', new BufferAttribute(lifted, 3))
  top.computeVertexNormals()
  const delta = new Float32Array(count * 3)
  for (let i = 0; i < delta.length; i++) delta[i] = lifted[i] - base[i]
  geo.morphAttributes.position = [new BufferAttribute(delta, 3)]
  geo.morphAttributes.normal = [top.getAttribute('normal').clone()]
  geo.morphTargetsRelative = true
  top.dispose()

  // Normals as absolute values would also need morphTargetsRelative = false; store them relative.
  const n0 = geo.getAttribute('normal').array as Float32Array
  const n1 = geo.morphAttributes.normal[0].array as Float32Array
  for (let i = 0; i < n1.length; i++) n1[i] -= n0[i]

  geo.computeBoundingSphere()
  if (geo.boundingSphere) geo.boundingSphere.radius += 1 // room for the lifted shape
  cache.set(key, geo)
  return geo
}
