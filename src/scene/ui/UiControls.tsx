import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { folder, monitor, useControls } from 'leva'
import { speed, speedSettings, updateSpeed } from '../../state/speed'
import { numberSettings } from './dayNumber'
import { powderSettings } from './PowderTrail'

/** Debug panel → UI: day number, scroll-speed feedback, powder trail. Also updates the shared speed. */
export function UiControls() {
  // Runs before the other frame callbacks, so every reader sees this frame's speed.
  useFrame((_, delta) => updateSpeed(delta), -1)

  const n = numberSettings
  const s = speedSettings
  const p = powderSettings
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
        leanMax: { value: s.leanMax, min: 0, max: 60, step: 0.5, label: 'lean max °' },
        giftLean: { value: s.giftLean, min: 0, max: 1.5, step: 0.01, label: 'gift lean ×' },
        leanStiffness: { value: s.leanStiffness, min: 10, max: 500, step: 5, label: 'lean stiffness' },
        leanDamping: { value: s.leanDamping, min: 0.5, max: 40, step: 0.5, label: 'lean damping', hint: 'Lower = more wobble when the ball stops' },
        stretch: { value: s.stretch, min: 0, max: 1.5, step: 0.01, label: 'number stretch', hint: 'Extra height at full speed, grown from the leading edge' },
        blur: { value: s.blur, min: 0, max: 0.5, step: 0.005, label: 'number blur', hint: 'Length of the blur trail behind the motion, in digit heights' },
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
      leanMax: v.leanMax,
      giftLean: v.giftLean,
      leanStiffness: v.leanStiffness,
      leanDamping: v.leanDamping,
      stretch: v.stretch,
      blur: v.blur,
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
