import { useEffect, useMemo, type ReactElement } from 'react'
import { useControls, folder, monitor } from 'leva'
import { Vector2 } from 'three'
import {
  Bloom,
  EffectComposer,
  LensDistortion,
  TiltShift2,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { GradientBackground } from './GradientBackground'
import { Snow } from './Snow'
import { SpeedFx } from './SpeedFx'
import { speedFeel, speedFeelSettings, speedFeelTuning } from '../../state/speedFeel'

/** Background, snow and post-processing, each with its own switch in the debug panel. */
export function Look() {
  const bg = useControls('Look', {
    background: folder(
      {
        gradient: true,
        cobalt: '#1f4fff',
        navy: '#08196b',
        edge: '#8f7bff',
        top: '#4fb3d9',
        halo: { value: 0.42, min: 0.1, max: 1.2, step: 0.01 },
        haloX: { value: 0.5, min: 0, max: 1, step: 0.01, label: 'halo x' },
        haloY: { value: 0.47, min: 0, max: 1, step: 0.01, label: 'halo y' },
        scrollAmount: { value: 1, min: 0, max: 2, step: 0.01, label: 'scroll effect' },
        loopDays: { value: 6, min: 1, max: 24, step: 0.5, label: 'loop (days)' },
      },
      { collapsed: true },
    ),
  })

  const snow = useControls('Look', {
    snow: folder(
      {
        snowOn: { value: true, label: 'snow' },
        snowCount: { value: 450, min: 0, max: 3000, step: 10, label: 'count' },
        snowSize: { value: 1.1, min: 0.1, max: 4, step: 0.05, label: 'size' },
        snowSpeed: { value: 0.35, min: 0, max: 3, step: 0.01, label: 'fall speed' },
        snowOpacity: { value: 0.8, min: 0, max: 1, step: 0.01, label: 'opacity' },
        scrollPush: { value: 1.4, min: 0, max: 6, step: 0.05, label: 'scroll push' },
        snowColor: { value: '#ffffff', label: 'colour' },
      },
      { collapsed: true },
    ),
  })

  const fx = useControls('Look', {
    'post-fx': folder(
      {
        postFx: { value: true, label: 'enabled' },
        bloom: true,
        bloomIntensity: { value: 0.8, min: 0, max: 4, step: 0.05, label: 'bloom intensity' },
        bloomThreshold: { value: 1.05, min: 0, max: 2, step: 0.01, label: 'bloom threshold', hint: 'Only things brighter than this glow (star, lines, rim)' },
        bloomSmoothing: { value: 0.2, min: 0, max: 1, step: 0.01, label: 'bloom smoothing' },
        fisheye: true,
        fisheyeAmount: { value: 0.06, min: -0.5, max: 0.5, step: 0.005, label: 'fisheye amount' },
        fisheyeZoom: { value: 0.88, min: 0.5, max: 1.5, step: 0.005, label: 'fisheye zoom', hint: 'Lower until the black corners disappear' },
        tiltShift: false,
        tiltBlur: { value: 0.12, min: 0, max: 0.5, step: 0.005, label: 'tilt blur' },
        tiltTaper: { value: 0.55, min: 0, max: 1, step: 0.01, label: 'tilt taper' },
        tiltStart: { value: 0.12, min: 0, max: 1, step: 0.01, label: 'tilt start y' },
        tiltEnd: { value: 0.88, min: 0, max: 1, step: 0.01, label: 'tilt end y' },
        vignette: true,
        vignetteDarkness: { value: 0.45, min: 0, max: 1.5, step: 0.01, label: 'vignette' },
      },
      { collapsed: true },
    ),
  })

  const feel = useControls('Look', {
    'speed feel': folder(
      {
        feel: monitor(() => speedFeel.drive, { graph: true, interval: 30 }),
        feelAmount: { value: speedFeelSettings.amount, min: 0, max: 2, step: 0.01, label: 'amount', hint: 'Scales every speed-feel effect (0 = off, 1 = default, 2 = double)' },
        feelStreaks: { value: speedFeelSettings.streaks, label: 'snow streaks', hint: 'Flakes stretch into streaks while rolling' },
        feelStreakLength: { value: speedFeelTuning.streakLength, min: 0, max: 13, step: 0.1, label: 'streak length', hint: 'How long the flakes stretch at full speed, in flake sizes (before amount; slow rolls get a share of it)' },
        feelCamera: { value: speedFeelSettings.camera, label: 'camera pull back', hint: 'The camera backs off and the lens widens a little while rolling, then springs back' },
        feelEdgeBlur: { value: speedFeelSettings.edgeBlur, label: 'edge blur', hint: 'Top and bottom of the screen smear along the roll (needs post-fx)' },
        feelFringe: { value: speedFeelSettings.fringe, label: 'colour fringe', hint: 'Red/blue split at the edges at high speed (needs post-fx)' },
      },
      { collapsed: true },
    ),
  })

  useEffect(() => {
    speedFeelTuning.streakLength = feel.feelStreakLength
    Object.assign(speedFeelSettings, {
      amount: feel.feelAmount,
      streaks: feel.feelStreaks,
      camera: feel.feelCamera,
      edgeBlur: feel.feelEdgeBlur,
      fringe: feel.feelFringe,
    })
  }, [feel.feelAmount, feel.feelStreaks, feel.feelStreakLength, feel.feelCamera, feel.feelEdgeBlur, feel.feelFringe])

  const bgSettings = useMemo(
    () => ({
      cobalt: bg.cobalt,
      navy: bg.navy,
      edge: bg.edge,
      top: bg.top,
      halo: bg.halo,
      scrollAmount: bg.scrollAmount,
      loopDays: bg.loopDays,
      center: [bg.haloX, bg.haloY] as [number, number],
    }),
    [bg],
  )

  const distortion = useMemo(() => new Vector2(fx.fisheyeAmount, fx.fisheyeAmount), [fx.fisheyeAmount])
  const principal = useMemo(() => new Vector2(0, 0), [])
  const focal = useMemo(() => new Vector2(fx.fisheyeZoom, fx.fisheyeZoom), [fx.fisheyeZoom])

  // EffectComposer only takes real elements, so build the list without false/null.
  const effects: ReactElement[] = []
  if (fx.bloom)
    effects.push(
      <Bloom
        key="bloom"
        mipmapBlur
        intensity={fx.bloomIntensity}
        luminanceThreshold={fx.bloomThreshold}
        luminanceSmoothing={fx.bloomSmoothing}
      />,
    )
  if (fx.fisheye)
    effects.push(
      <LensDistortion key="fisheye" distortion={distortion} principalPoint={principal} focalLength={focal} skew={0} />,
    )
  if (fx.tiltShift)
    effects.push(
      <TiltShift2
        key="tilt"
        blur={fx.tiltBlur}
        taper={fx.tiltTaper}
        start={[0.5, fx.tiltStart]}
        end={[0.5, fx.tiltEnd]}
      />,
    )
  if (feel.feelEdgeBlur || feel.feelFringe) effects.push(<SpeedFx key="speed" />)
  if (fx.vignette) effects.push(<Vignette key="vignette" darkness={fx.vignetteDarkness} offset={0.35} />)
  // The composer renders in linear HDR, so the renderer's ACES tone mapping must be redone here, last.
  effects.push(<ToneMapping key="tonemap" mode={ToneMappingMode.ACES_FILMIC} />)

  return (
    <>
      {bg.gradient && <GradientBackground settings={bgSettings} />}
      {snow.snowOn && (
        <Snow
          settings={{
            count: snow.snowCount,
            size: snow.snowSize,
            speed: snow.snowSpeed,
            opacity: snow.snowOpacity,
            scrollPush: snow.scrollPush,
            color: snow.snowColor,
          }}
        />
      )}
      {fx.postFx && effects.length > 0 && (
        <EffectComposer multisampling={4} key={effects.map((e) => e.key).join('-')}>
          {effects}
        </EffectComposer>
      )}
    </>
  )
}
