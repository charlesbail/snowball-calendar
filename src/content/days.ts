/**
 * What's behind each gift. Placeholder content: replace title/text per day.
 * day is 1-based (1 … 24).
 */
export interface DayContent {
  day: number
  title: string
  text: string
}

const PLACEHOLDER_LINES = [
  'A warm drink and a good book.',
  'Call someone you miss.',
  'Build a tiny snowman.',
  'Bake something that smells like cinnamon.',
  'Write a card by hand.',
  'Take a slow winter walk.',
  'Hang one more ornament.',
  'Learn a new carol.',
  'Make paper snowflakes.',
  'Light a candle and breathe.',
  'Share a cookie with a neighbour.',
  'Watch the first frost.',
  'Wrap a surprise for a friend.',
  'Dance to a holiday song.',
  'Count the stars tonight.',
  'Make hot chocolate from scratch.',
  'Plan a cosy movie night.',
  'Leave a kind note somewhere.',
  'Try a new winter recipe.',
  'Tidy one small corner.',
  'Send a photo that makes someone smile.',
  'Go sledding, even in your head.',
  'Wrap the last gifts.',
  'Merry Christmas Eve! ✨',
]

export const DAYS: DayContent[] = PLACEHOLDER_LINES.map((text, i) => ({
  day: i + 1,
  title: `Day ${i + 1}`,
  text,
}))

export const FINALE_DAY = 24
