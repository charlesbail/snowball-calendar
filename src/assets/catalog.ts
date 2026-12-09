/**
 * Noël collection models from 3DGarden (https://www.3dgarden.app/collection/noel).
 * Files live in /public/models/<slug>.glb (git-ignored; re-download with the 3DGarden MCP).
 * size = [width, height, depth] in metres, measured by 3DGarden. Every model stands on y = 0.
 *
 * Left out on purpose (too big next to a gift): snowy chalets, fallen pines,
 * ice arches, ice caves, ice pillars 08/09, string lights.
 */

export type Vec3 = [number, number, number]

export type PropKind =
  | 'tree'
  | 'snowman'
  | 'animal'
  | 'sled'
  | 'ski'
  | 'sign'
  | 'fence'
  | 'furniture'
  | 'rock'
  | 'ice'
  | 'deco'

export interface ModelInfo {
  slug: string
  size: Vec3
}

export interface PropInfo extends ModelInfo {
  kind: PropKind
}

export const GIFTS: ModelInfo[] = [
  { slug: 'gift-01', size: [0.416, 0.658, 0.416] },
  { slug: 'gift-02', size: [0.416, 0.507, 0.416] },
  { slug: 'gift-03', size: [0.416, 0.507, 0.416] },
  { slug: 'gift-04', size: [0.416, 0.658, 0.416] },
  { slug: 'gift-pack-01', size: [2.036, 1.433, 1.467] },
  { slug: 'gift-pack-02', size: [1.983, 1.32, 1.7] },
]

export const PROPS: PropInfo[] = [
  // trees & bushes
  { slug: 'snow-pine-01', size: [1.794, 4.224, 1.808], kind: 'tree' },
  { slug: 'snow-pine-02', size: [1.987, 3.159, 1.897], kind: 'tree' },
  { slug: 'snow-pine-03', size: [1.155, 3.402, 1.168], kind: 'tree' },
  { slug: 'snow-pine-04', size: [1.29, 3.802, 1.305], kind: 'tree' },
  { slug: 'snow-pine-05', size: [1.894, 3.159, 1.989], kind: 'tree' },
  { slug: 'snow-pine-pack', size: [3.906, 3.402, 2.64], kind: 'tree' },
  { slug: 'snowbush-01', size: [1.044, 0.949, 1.04], kind: 'tree' },
  { slug: 'snowbush-02', size: [1.415, 0.876, 0.979], kind: 'tree' },
  { slug: 'tree-stump', size: [1.151, 1.287, 1.234], kind: 'tree' },
  // snowmen
  { slug: 'snowman-01', size: [1.084, 1.096, 0.517], kind: 'snowman' },
  { slug: 'snowman-02', size: [1.029, 0.889, 0.515], kind: 'snowman' },
  { slug: 'snowman-03', size: [0.98, 0.756, 0.507], kind: 'snowman' },
  { slug: 'snowman-04', size: [0.969, 0.868, 0.521], kind: 'snowman' },
  { slug: 'snowball', size: [1.588, 1.588, 1.63], kind: 'snowman' },
  // animals
  { slug: 'pinguin-01', size: [1.177, 1.216, 1.575], kind: 'animal' },
  { slug: 'penguin-02', size: [1.028, 1.165, 1.387], kind: 'animal' },
  // sleds
  { slug: 'wooden-sled', size: [1.101, 0.733, 2.434], kind: 'sled' },
  { slug: 'wooden-sled-02', size: [1.603, 1.556, 2.434], kind: 'sled' },
  { slug: 'wooden-sled-03', size: [1.101, 1.582, 2.434], kind: 'sled' },
  { slug: 'wooden-sled-04', size: [1.172, 1.564, 2.66], kind: 'sled' },
  { slug: 'wooden-sled-05', size: [1.137, 1.725, 2.434], kind: 'sled' },
  // ski
  { slug: 'ski-01', size: [0.787, 0.761, 1.35], kind: 'ski' },
  { slug: 'ski-02', size: [0.787, 0.761, 1.35], kind: 'ski' },
  { slug: 'ski-03', size: [0.787, 0.761, 1.35], kind: 'ski' },
  { slug: 'ski-rack-01', size: [1.977, 1.558, 1.11], kind: 'ski' },
  { slug: 'ski-rack', size: [3.107, 1.558, 1.11], kind: 'ski' },
  { slug: 'slalom-gate-01', size: [1.309, 2.481, 0.285], kind: 'ski' },
  { slug: 'slalom-gate-02', size: [1.329, 2.466, 0.301], kind: 'ski' },
  // signs
  { slug: 'ski-trail-sign-01', size: [0.712, 0.914, 0.303], kind: 'sign' },
  { slug: 'ski-trail-sign-02', size: [0.389, 1.86, 0.097], kind: 'sign' },
  { slug: 'frozen-warning-sign', size: [0.795, 1.454, 0.213], kind: 'sign' },
  { slug: 'frozen-warning-sign-02', size: [2.53, 1.456, 0.419], kind: 'sign' },
  { slug: 'road-barrier-01', size: [1.435, 3.023, 0.254], kind: 'sign' },
  { slug: 'road-barrier-02', size: [1.973, 2.345, 0.2], kind: 'sign' },
  { slug: 'mailbox', size: [0.459, 1.042, 0.303], kind: 'sign' },
  // fences
  { slug: 'snow-fence-01', size: [4.646, 1.119, 0.483], kind: 'fence' },
  { slug: 'snow-fence-02', size: [4.803, 2.742, 0.4], kind: 'fence' },
  { slug: 'snow-fence-03', size: [2.012, 0.746, 0.349], kind: 'fence' },
  { slug: 'snow-fence-04', size: [1.541, 1.095, 0.412], kind: 'fence' },
  { slug: 'snow-fence-05', size: [1.555, 2.815, 0.364], kind: 'fence' },
  // furniture
  { slug: 'wooden-bench-01', size: [1.533, 0.601, 0.713], kind: 'furniture' },
  { slug: 'wooden-bench-02', size: [1.054, 0.601, 0.713], kind: 'furniture' },
  { slug: 'streetlight', size: [0.353, 2.996, 0.353], kind: 'furniture' },
  { slug: 'snowy-log-pile-01', size: [1.547, 0.901, 1.152], kind: 'furniture' },
  { slug: 'snowy-log-pile-02', size: [1.936, 0.601, 0.768], kind: 'furniture' },
  { slug: 'snowy-log-pile-03', size: [2.848, 0.884, 1.13], kind: 'furniture' },
  // rocks
  { slug: 'snowy-rock-01', size: [2.317, 1.635, 2.212], kind: 'rock' },
  { slug: 'snowy-rock-02', size: [1.545, 1.09, 1.475], kind: 'rock' },
  { slug: 'snowy-rock-03', size: [1.016, 1.195, 0.899], kind: 'rock' },
  { slug: 'snowy-rock-04', size: [1.548, 1.158, 1.524], kind: 'rock' },
  { slug: 'snowy-rock-05', size: [2.161, 1.737, 1.755], kind: 'rock' },
  { slug: 'snowy-rock-06', size: [1.524, 1.793, 1.348], kind: 'rock' },
  // ice
  { slug: 'ice-block-01', size: [1.14, 1.856, 2.286], kind: 'ice' },
  { slug: 'ice-block-02', size: [1.139, 1.853, 3.352], kind: 'ice' },
  { slug: 'ice-block-03', size: [1.14, 1.858, 3.196], kind: 'ice' },
  { slug: 'ice-block-04', size: [1.14, 2.06, 3.196], kind: 'ice' },
  { slug: 'ice-pillar-01', size: [2.593, 2.195, 2.776], kind: 'ice' },
  { slug: 'ice-pillar-02', size: [2.048, 3.105, 2.172], kind: 'ice' },
  { slug: 'ice-pillar-03', size: [1.857, 2.506, 1.446], kind: 'ice' },
  { slug: 'ice-pillar-04', size: [1.648, 2.554, 1.564], kind: 'ice' },
  { slug: 'ice-pillar-05', size: [3.074, 0.997, 2.03], kind: 'ice' },
  { slug: 'ice-pillar-06', size: [2.949, 2.143, 2.163], kind: 'ice' },
  { slug: 'ice-pillar-07', size: [4.229, 3.315, 2.157], kind: 'ice' },
  { slug: 'ice-spike-01', size: [4.59, 1.325, 1.515], kind: 'ice' },
  { slug: 'ice-spike-02', size: [1.861, 1.649, 1.861], kind: 'ice' },
  { slug: 'ice-spike-03', size: [2.339, 1.567, 1.01], kind: 'ice' },
  { slug: 'ice-spike-04', size: [2.339, 0.884, 1.01], kind: 'ice' },
  { slug: 'ice-spike-05', size: [1.45, 1.648, 1.194], kind: 'ice' },
  { slug: 'ice-spike-06', size: [1.651, 0.846, 0.685], kind: 'ice' },
  { slug: 'ice-spike-07', size: [0.574, 1.56, 0.571], kind: 'ice' },
  { slug: 'ice-spike-08', size: [0.409, 1.682, 0.407], kind: 'ice' },
  // decorations
  { slug: 'christmas-ball-01', size: [1.27, 1.526, 1.269], kind: 'deco' },
  { slug: 'christmas-ball-02', size: [1.27, 1.526, 1.269], kind: 'deco' },
  { slug: 'christmas-ball-03', size: [1.27, 1.526, 1.269], kind: 'deco' },
  { slug: 'christmas-ball-04', size: [1.27, 1.526, 1.269], kind: 'deco' },
]

export const ALL_MODELS: ModelInfo[] = [...GIFTS, ...PROPS]

export const modelUrl = (slug: string) => `/models/${slug}.glb`

/** Draco decoder served locally (copied from three/examples/jsm/libs/draco/gltf). */
export const DRACO_PATH = '/draco/'

/** Lighting rig shared by the whole Noël collection (from 3DGarden). */
export const NOEL_LIGHTING = {
  exposure: 1,
  environmentIntensity: 0.45,
  key: { intensity: 2.5, direction: [0.52, 0.743, 0.421] as Vec3 },
  fill: { intensity: 0.2, position: [-5, 1.5, 4] as Vec3 },
  rim: { intensity: 0.75, position: [-3, 4, -6] as Vec3 },
  hemisphere: 0.14,
  ambient: 0.035,
}
