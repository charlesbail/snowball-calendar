import { createContext, useContext } from 'react'
import type { LayoutSettings } from '../../content/layout'

export interface ContentSettings extends Omit<LayoutSettings, 'dayAngle'> {
  giftSize: number
  /** Bumped by "replay reveal" to restart the current day's opening animation. */
  replayToken: number
}

export const defaultContentSettings: ContentSettings = {
  seed: 1,
  propCount: 7,
  propSize: 0.3,
  spread: 62,
  alongSpan: 0.25,
  giftClear: 0.36,
  giftSize: 1,
  replayToken: 0,
}

export const ContentSettingsContext = createContext<ContentSettings>(defaultContentSettings)
export const useContentSettings = () => useContext(ContentSettingsContext)
