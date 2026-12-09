import type { PropPlacement } from '../../content/layout'
import { usePropModel } from './useTintedModel'

/** One decorative prop in white clay (shared tint). */
export function Prop({ placement }: { placement: PropPlacement }) {
  const model = usePropModel(placement.prop.slug)
  return <primitive object={model} scale={placement.scale} />
}
