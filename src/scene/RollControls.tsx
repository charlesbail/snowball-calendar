import { useEffect } from 'react'
import { button, folder, monitor, useControls } from 'leva'
import { DAY_COUNT, currentDay, progress, rollSettings, snapTo } from '../state/roll'
import { sinkSettings } from './content/SurfaceItem'

/** Debug panel for the roll: feel (spring, drag, fling), layout (day angle, sinking) and navigation. */
export function RollControls() {
  const [values, set] = useControls('Roll', () => ({
    navigate: folder({
      day: monitor(() => currentDay() + 1, { graph: false, interval: 100 }),
      progress: monitor(() => progress.get(), { graph: true, interval: 30 }),
      'go to': { value: 1, min: 1, max: DAY_COUNT, step: 1 },
      jump: button((get) => snapTo(get('Roll.navigate.go to') - 1, 0)),
      '◀ prev': button(() => snapTo(currentDay() - 1, 0)),
      'next ▶': button(() => snapTo(currentDay() + 1, 0)),
    }),
    feel: folder({
      sensitivity: { value: rollSettings.sensitivity, min: 0.2, max: 5, step: 0.05, hint: 'Days per full-screen swipe' },
      momentum: { value: rollSettings.momentum, min: 0, max: 1, step: 0.01, hint: 'Fling distance (s of velocity)' },
      maxSkip: { value: rollSettings.maxSkip, min: 1, max: 10, step: 1, label: 'max skip', hint: 'Most days one fling can travel' },
      stiffness: { value: rollSettings.stiffness, min: 20, max: 600, step: 5 },
      damping: { value: rollSettings.damping, min: 2, max: 80, step: 1 },
      rubber: { value: rollSettings.rubber, min: 0, max: 1, step: 0.01, hint: 'Resistance past day 1 / 24' },
      wheelSpeed: { value: rollSettings.wheelSpeed, min: 0.05, max: 2, step: 0.05, label: 'wheel speed' },
      swipeUpIsNext: { value: rollSettings.swipeUpIsNext, label: 'swipe up = next' },
    }),
    layout: folder({
      dayAngle: { value: rollSettings.dayAngle, min: 30, max: 180, step: 1, label: 'day angle °' },
      offset: { value: rollSettings.offset, min: -60, max: 60, step: 0.5, label: 'roll offset °', hint: 'Rotates the whole ball: >0 tips today towards you, <0 away' },
      sinkStart: { value: sinkSettings.start, min: 0, max: 180, step: 1, label: 'sink start °' },
      sinkEnd: { value: sinkSettings.end, min: 0, max: 180, step: 1, label: 'sink end °' },
      sinkBackStart: { value: sinkSettings.backStart, min: 0, max: 180, step: 1, label: 'back sink start °', hint: 'Tomorrow, on the back of the ball' },
      sinkBackEnd: { value: sinkSettings.backEnd, min: 0, max: 180, step: 1, label: 'back sink end °' },
      sinkDepth: { value: sinkSettings.depth, min: 0, max: 1, step: 0.01, label: 'sink depth' },
    }),
    'snow mound': folder({
      mound: { value: sinkSettings.mound, hint: 'Snow piles up around items while they sink' },
      moundWidth: { value: sinkSettings.moundWidth, min: 1, max: 3, step: 0.05, label: 'width', hint: '× the item footprint' },
      moundHeight: { value: sinkSettings.moundHeight, min: 0, max: 1, step: 0.01, label: 'height', hint: 'Fraction of what is left of the item' },
      moundRise: { value: sinkSettings.moundRise, min: 0.01, max: 1, step: 0.01, label: 'rise until', hint: 'Sink progress where the mound is full height' },
      moundFall: { value: sinkSettings.moundFall, min: 0, max: 0.99, step: 0.01, label: 'flatten from', hint: 'Sink progress where it starts flattening' },
    }),
  }))

  useEffect(() => {
    rollSettings.sensitivity = values.sensitivity
    rollSettings.momentum = values.momentum
    rollSettings.maxSkip = values.maxSkip
    rollSettings.stiffness = values.stiffness
    rollSettings.damping = values.damping
    rollSettings.rubber = values.rubber
    rollSettings.wheelSpeed = values.wheelSpeed
    rollSettings.swipeUpIsNext = values.swipeUpIsNext
    rollSettings.dayAngle = values.dayAngle
    rollSettings.offset = values.offset
    sinkSettings.start = values.sinkStart
    sinkSettings.end = Math.max(values.sinkEnd, values.sinkStart + 1)
    sinkSettings.backStart = values.sinkBackStart
    sinkSettings.backEnd = Math.max(values.sinkBackEnd, values.sinkBackStart + 1)
    sinkSettings.depth = values.sinkDepth
    sinkSettings.mound = values.mound
    sinkSettings.moundWidth = values.moundWidth
    sinkSettings.moundHeight = values.moundHeight
    sinkSettings.moundRise = values.moundRise
    sinkSettings.moundFall = Math.max(values.moundFall, 0)
  }, [values])

  // Keep the "go to" field in step with the current day.
  useEffect(() => progress.on('animationComplete', () => set({ 'go to': currentDay() + 1 })), [set])

  return null
}
