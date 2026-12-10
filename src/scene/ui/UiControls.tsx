import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { folder, monitor, useControls } from 'leva'
import { speed, speedSettings, updateSpeed } from '../../state/speed'
import { updateSpeedFeel } from '../../state/speedFeel'
import { numberFx, numberSettings } from './dayNumber'
import { powderSettings } from './PowderTrail'

/** Debug panel → UI: day number, scroll-speed feedback, number smear, powder trail. Also updates the shared speed. */
export function UiControls() {
  // Runs before the other frame callbacks, so every reader sees this frame's speed.
  useFrame((_, delta) => {
    updateSpeed(delta)
    updateSpeedFeel(delta)
  }, -1)

  const n = numberSettings
  const s = speedSettings
  const p = powderSettings
  const f = numberFx
  const v = useControls('UI', {
    'day number': folder(
      {
        numberOn: { value: n.on, label: 'show' },
        numberColor: { value: n.color, label: 'colour', hint: 'Overlay blend: white brightens the background' },
        numberOpacity: { value: n.opacity, min: 0, max: 1, step: 0.01, label: 'opacity' },
        numberHeight: { value: n.height, min: 0.05, max: 0.4, step: 0.001, label: 'height', hint: 'Digit height / screen height, before the fisheye (0.18 matches the mockup with the default fisheye)' },
        numberX: { value: n.x, min: 0, max: 1, step: 0.005, label: 'x' },
        numberY: { value: n.y, min: 0, max: 1, step: 0.005, label: 'y', hint: 'Centre of the digits, 0 = bottom, before the fisheye' },
        numberSpacing: { value: n.spacing, min: -0.2, max: 0.2, step: 0.005, label: 'spacing', hint: 'Letter spacing in em (mockup -0.04)' },
        numberPad: { value: n.pad, label: 'pad 01' },
      },
      { collapsed: true },
    ),
    'speed fx': folder(
      {
        speed: monitor(() => speed.norm, { graph: true, interval: 30 }),
        fullSpeed: { value: s.fullSpeed, min: 0.5, max: 20, step: 0.1, label: 'full at (days/s)', hint: 'Roll speed that gives the full effect' },
        smoothing: { value: s.smoothing, min: 1, max: 40, step: 0.5, hint: 'How fast the effects follow the speed' },
        giftLeanMax: { value: s.giftLeanMax, min: 0, max: 80, step: 0.5, label: 'gift lean °', hint: 'How far the gift tips back at full speed. The main value: the props follow it' },
        propLean: { value: s.propLean, min: 0, max: 2, step: 0.01, label: 'props lean ×', hint: 'Props lean as a fraction of the gift (0.46 × 47.5° ≈ 22°); each prop also varies ±15 %' },
        leanTiming: { value: s.leanTiming, min: 0, max: 0.9, step: 0.01, label: 'props timing var.', hint: 'Each prop rocks a bit faster or slower (0.6 = spring ±60 %), so they swing out of step when the ball stops. 0 = all in step' },
        leanStiffness: { value: s.leanStiffness, min: 10, max: 500, step: 5, label: 'lean stiffness' },
        leanDamping: { value: s.leanDamping, min: 0.5, max: 40, step: 0.5, label: 'lean damping', hint: 'Lower = more wobble when the ball stops' },
      },
      { collapsed: true },
    ),
    'gift squash': folder(
      {
        giftSquash: { value: s.giftSquash, min: 0, max: 0.4, step: 0.005, label: 'squash', hint: 'How much shorter the gift gets while rolling at full speed (0.12 = 12 %)' },
        giftJolt: { value: s.giftJolt, min: 0, max: 0.5, step: 0.005, label: 'jolt', hint: 'Pop when the ball slows down: about how much taller it springs up after a full-speed stop' },
        giftBulge: { value: s.giftBulge, min: 0, max: 1.5, step: 0.01, label: 'bulge', hint: 'How much wider it gets when shorter (1 = keeps its volume, 0 = only the height changes)' },
        giftSquashStiffness: { value: s.giftSquashStiffness, min: 20, max: 600, step: 5, label: 'stiffness', hint: 'Higher = faster, tighter wobble' },
        giftSquashDamping: { value: s.giftSquashDamping, min: 0.5, max: 40, step: 0.5, label: 'damping', hint: 'Lower = more jelly wobble when the ball stops' },
      },
      { collapsed: true },
    ),
    'number fx': folder(
      {
        fxStyle: { value: f.style, options: { stretch: 'stretch', 'tail only': 'tail' }, label: 'style', hint: 'stretch: the number gets taller. tail only: it keeps its shape and a fading trail grows behind it' },
        fxRoll: { value: f.roll, min: 0, max: 3, step: 0.01, label: 'stretch', hint: 'How long the number gets during a normal day-to-day roll, even a slow one (1.4 ≈ 1.4× its height longer; 0 = only speed stretches it)' },
        fxRollRise: { value: f.rollRise, min: 0.01, max: 0.5, step: 0.01, label: 'grow in', hint: 'How quickly the stretch appears when you start rolling: fully stretched after this share of the way (lower = stretches as soon as you touch)' },
        fxRollFall: { value: f.rollFall, min: 0.01, max: 0.5, step: 0.01, label: 'let go', hint: 'How late the stretch goes away: it shrinks back over this last share of the way (lower = stays stretched until the end, then snaps back)' },
        fxStretch: { value: f.stretch, min: 0, max: 2.5, step: 0.01, label: 'speed +', hint: 'Extra stretch when rolling fast (flicks, skipping days), added on top' },
        fxMaxStretch: { value: f.maxStretch, min: 0.2, max: 5, step: 0.05, label: 'max stretch', hint: 'Cap on the total (about 2.5 reaches behind the ball)' },
        fxTailOpacity: { value: f.tailOpacity, min: 0, max: 1, step: 0.01, label: 'tail opacity', hint: 'Tail only: opacity where the trail starts' },
        fxResponse: { value: f.response, min: 0.5, max: 15, step: 0.1, label: 'response (days/s)', hint: 'Lower = stronger at a calm swipe' },
        fxSquash: { value: f.squash, min: 0, max: 1.5, step: 0.01, label: 'squash', hint: 'Thinner when stretched (1 = keeps its area)' },
        fxTaper: { value: f.taper, label: 'taper', hint: 'The tail stretches more than the head' },
        fxStreaks: { value: f.streaks, label: 'streaks', hint: 'The tail breaks into drip-like streaks' },
        fxStreakAmount: { value: f.streakAmount, min: 0, max: 1, step: 0.01, label: 'streak amount', hint: 'How much the streak lengths differ' },
        fxStreakCount: { value: f.streakCount, min: 4, max: 30, step: 1, label: 'streak count', hint: 'Streaks across one digit cell (fewer = wider drips, rounder tips show more)' },
        fxStreakRound: { value: f.streakRound, min: 0, max: 1, step: 0.01, label: 'tip roundness', hint: '0 = flat square ends, 1 = each streak ends in a half-circle (notches between drips). The tips also fade softly' },
        fxEchoes: { value: f.echoes, label: 'echoes', hint: 'Faded copies behind' },
        fxEchoGap: { value: f.echoGap, min: 0.05, max: 1, step: 0.01, label: 'echo gap' },
        fxBlur: { value: f.blur, label: 'blur', hint: 'Smooth blur trail behind' },
        fxBlurLength: { value: f.blurLength, min: 0, max: 1.5, step: 0.005, label: 'blur length' },
        fxAhead: { value: f.ahead, min: 0, max: 3, step: 0.05, label: 'leaving ahead', hint: 'The leaving number runs ahead of the finger (0 = moves with it, 1 = twice as fast at the start)' },
        fxGap: { value: f.gap, min: 1, max: 4, step: 0.05, label: 'number gap', hint: 'Distance between numbers on the strip, in digit cells' },
        fxTopFade: { value: f.topFade, min: 0, max: 0.4, step: 0.005, label: 'top fade', hint: 'Fraction of the screen height where the outgoing number fades out' },
        fxStiffness: { value: f.stiffness, min: 20, max: 600, step: 5, label: 'spring stiffness' },
        fxDamping: { value: f.damping, min: 1, max: 60, step: 0.5, label: 'spring damping', hint: 'Lower = more squash and wobble when the ball stops' },
      },
      { collapsed: true },
    ),
    powder: folder(
      {
        powderOn: { value: p.on, label: 'show' },
        powderRate: { value: p.rate, min: 0, max: 600, step: 5, label: 'rate', hint: 'Puffs per second at full speed' },
        powderThreshold: { value: p.threshold, min: 0, max: 0.95, step: 0.01, label: 'threshold', hint: 'Fraction of full speed before any powder' },
        powderKick: { value: p.kick, min: 0, max: 1, step: 0.01, label: 'kick', hint: 'Share of the surface speed' },
        powderPop: { value: p.pop, min: 0, max: 3, step: 0.05, label: 'pop' },
        powderGravity: { value: p.gravity, min: -2, max: 6, step: 0.05, label: 'gravity' },
        powderDrag: { value: p.drag, min: 0, max: 10, step: 0.1, label: 'drag' },
        powderLife: { value: p.life, min: 0.1, max: 3, step: 0.05, label: 'life (s)' },
        powderSize: { value: p.size, min: 0.1, max: 20, step: 0.1, label: 'size' },
        powderOpacity: { value: p.opacity, min: 0, max: 1, step: 0.01, label: 'opacity' },
        powderColor: { value: p.color, label: 'colour' },
      },
      { collapsed: true },
    ),
  })

  useEffect(() => {
    Object.assign(numberSettings, {
      on: v.numberOn,
      color: v.numberColor,
      opacity: v.numberOpacity,
      height: v.numberHeight,
      x: v.numberX,
      y: v.numberY,
      spacing: v.numberSpacing,
      pad: v.numberPad,
    })
    Object.assign(speedSettings, {
      fullSpeed: v.fullSpeed,
      smoothing: v.smoothing,
      giftLeanMax: v.giftLeanMax,
      propLean: v.propLean,
      leanTiming: v.leanTiming,
      leanStiffness: v.leanStiffness,
      leanDamping: v.leanDamping,
      giftSquash: v.giftSquash,
      giftJolt: v.giftJolt,
      giftBulge: v.giftBulge,
      giftSquashStiffness: v.giftSquashStiffness,
      giftSquashDamping: v.giftSquashDamping,
    })
    Object.assign(numberFx, {
      style: v.fxStyle as 'stretch' | 'tail',
      roll: v.fxRoll,
      rollRise: v.fxRollRise,
      rollFall: v.fxRollFall,
      stretch: v.fxStretch,
      maxStretch: v.fxMaxStretch,
      tailOpacity: v.fxTailOpacity,
      response: v.fxResponse,
      squash: v.fxSquash,
      taper: v.fxTaper,
      streaks: v.fxStreaks,
      streakAmount: v.fxStreakAmount,
      streakCount: v.fxStreakCount,
      streakRound: v.fxStreakRound,
      echoes: v.fxEchoes,
      echoGap: v.fxEchoGap,
      blur: v.fxBlur,
      blurLength: v.fxBlurLength,
      gap: v.fxGap,
      ahead: v.fxAhead,
      topFade: v.fxTopFade,
      stiffness: v.fxStiffness,
      damping: v.fxDamping,
    })
    Object.assign(powderSettings, {
      on: v.powderOn,
      rate: v.powderRate,
      threshold: v.powderThreshold,
      kick: v.powderKick,
      pop: v.powderPop,
      gravity: v.powderGravity,
      drag: v.powderDrag,
      life: v.powderLife,
      size: v.powderSize,
      opacity: v.powderOpacity,
      color: v.powderColor,
    })
  }, [v])

  return null
}
