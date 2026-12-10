import { useEffect, useState, type ReactNode } from 'react'
import { button, folder, useControls } from 'leva'
import { resetOpened } from '../../state/opened'
import { ghostUniforms, giftLift, giftSat, propTint } from '../tint'
import { ContentSettingsContext, defaultContentSettings as D } from './settings'

/** Debug panel for what's on each day, and the provider that hands the values to the scene. */
export function ContentControls({ children }: { children: ReactNode }) {
  const [replayToken, setReplayToken] = useState(0)

  const [v, set] = useControls('Content', () => ({
    layout: folder({
      seed: { value: D.seed, min: 0, max: 9999, step: 1, hint: 'Prop placement seed' },
      reshuffle: button(() => set({ seed: Math.floor(Math.random() * 9999) })),
      propCount: { value: D.propCount, min: 0, max: 16, step: 1, label: 'props / day' },
      propSize: { value: D.propSize, min: 0.1, max: 0.8, step: 0.01, label: 'prop size' },
      spread: { value: D.spread, min: 10, max: 90, step: 1, label: 'side spread °' },
      alongSpan: { value: D.alongSpan, min: 0.1, max: 0.6, step: 0.01, label: 'along spread', hint: 'Fraction of the day angle, each side' },
      giftClear: { value: D.giftClear, min: 0.1, max: 0.8, step: 0.01, label: 'gift clearance' },
      giftSize: { value: D.giftSize, min: 0.4, max: 2, step: 0.01, label: 'gift size' },
    }),
    colours: folder({
      propWhite: { value: propTint.uLift.value, min: 0, max: 1, step: 0.01, label: 'props white', hint: '0 = original colours, 1 = pure white' },
      propSat: { value: propTint.uSat.value, min: 0, max: 1.5, step: 0.01, label: 'props saturation' },
      giftSat: { value: giftSat.value, min: 0, max: 2, step: 0.01, label: 'gift saturation' },
      giftWhite: { value: giftLift.value, min: 0, max: 1, step: 0.01, label: 'gift white' },
    }),
    ghost: folder(
      {
        ghostOn: { value: true, label: 'ghost', hint: 'The other day, at the bottom of the ball, turns see-through and blue' },
        ghostColor: { value: '#' + ghostUniforms.uGhostColor.value.getHexString(), label: 'colour' },
        ghostTint: { value: ghostUniforms.uGhostTint.value, min: 0, max: 1, step: 0.01, label: 'tint' },
        ghostOpacity: { value: ghostUniforms.uGhostOpacity.value, min: 0, max: 1, step: 0.01, label: 'opacity' },
        ghostStart: { value: ghostUniforms.uGhostStart.value, min: 0, max: 180, step: 1, label: 'from °', hint: 'Angle from the top where the ghost starts' },
        ghostEnd: { value: ghostUniforms.uGhostEnd.value, min: 0, max: 180, step: 1, label: 'full at °' },
      },
      { collapsed: true },
    ),
    reveal: folder({
      'replay reveal': button(() => setReplayToken((t) => t + 1)),
      'reset opened': button(() => resetOpened()),
    }),
  }))

  // Colour sliders write straight into the shared shader uniforms (no re-render needed).
  useEffect(() => {
    propTint.uLift.value = v.propWhite
    propTint.uSat.value = v.propSat
    giftSat.value = v.giftSat
    giftLift.value = v.giftWhite
  }, [v.propWhite, v.propSat, v.giftSat, v.giftWhite])

  useEffect(() => {
    const g = ghostUniforms
    g.uGhost.value = v.ghostOn ? 1 : 0
    g.uGhostColor.value.set(v.ghostColor)
    g.uGhostTint.value = v.ghostTint
    g.uGhostOpacity.value = v.ghostOpacity
    g.uGhostStart.value = v.ghostStart
    g.uGhostEnd.value = v.ghostEnd
  }, [v.ghostOn, v.ghostColor, v.ghostTint, v.ghostOpacity, v.ghostStart, v.ghostEnd])

  const settings = {
    seed: v.seed,
    propCount: v.propCount,
    propSize: v.propSize,
    spread: v.spread,
    alongSpan: v.alongSpan,
    giftClear: v.giftClear,
    giftSize: v.giftSize,
    replayToken,
  }

  return <ContentSettingsContext.Provider value={settings}>{children}</ContentSettingsContext.Provider>
}
