import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, type Group } from 'three'
import { progress, rollSettings } from '../state/roll'
import { ContentControls } from './content/ContentControls'
import { DaySlots } from './DaySlots'
import { DayLines } from './look/DayLines'
import { RollControls } from './RollControls'
import { Snowball } from './Snowball'
import { PowderTrail } from './ui/PowderTrail'
import { UiControls } from './ui/UiControls'
import { useRollInput } from './useRollInput'

/** The snowball and its days, rotating around X with the shared roll progress. */
export function RollingWorld({ inputEnabled = true }: { inputEnabled?: boolean }) {
  const world = useRef<Group>(null)
  useRollInput(inputEnabled)

  useFrame(() => {
    if (world.current) world.current.rotation.x = MathUtils.degToRad(progress.get() * rollSettings.dayAngle + rollSettings.offset)
  })

  return (
    <ContentControls>
      <RollControls />
      <UiControls />
      <Snowball ref={world}>
        <DaySlots />
        <DayLines />
        <PowderTrail />
      </Snowball>
    </ContentControls>
  )
}
