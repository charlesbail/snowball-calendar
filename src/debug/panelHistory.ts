import { levaStore } from 'leva'

/**
 * Save / undo / redo for every value in the Leva debug panel.
 *
 * - Save writes all current values to localStorage; they're re-applied on the next load
 *   (also to controls that mount later, e.g. when switching views).
 * - Undo / redo step through a history of edits. Edits made in a quick burst (dragging a
 *   slider) are grouped into one step.
 * - Reset goes back to the code defaults and forgets the saved values.
 */

type Values = Record<string, unknown>

const STORAGE_KEY = 'snowball-calendar:panel:v1'
const GROUP_MS = 400
const LIMIT = 100
/** Values that change by themselves and shouldn't be saved or undone. */
const IGNORED = new Set(['Roll.navigate.go to'])
const SKIPPED_TYPES = new Set(['BUTTON', 'BUTTON_GROUP', 'MONITOR'])

const defaults: Values = {}
const hydrated = new Set<string>()
/** Values as of the previous store change, so every edit knows what it replaced. */
let last: Values = {}
let history: Values[] = [{}]
let index = 0
let applying = false
let burstOpen = false
let timer: ReturnType<typeof setTimeout> | undefined
let savedAt = 0

const listeners = new Set<() => void>()
let snapshot = { canUndo: false, canRedo: false, savedAt: 0, hasSaved: false }
const emit = () => {
  snapshot = {
    canUndo: index > 0 || burstOpen,
    canRedo: !burstOpen && index < history.length - 1,
    savedAt,
    hasSaved: readSaved() !== null,
  }
  listeners.forEach((l) => l())
}

/**
 * One-time updates of the saved preset, for when a step changes defaults on purpose.
 * Each runs once per browser (its id is remembered) and only writes its own keys:
 * every other saved value stays as it was.
 */
const MIGRATIONS_KEY = 'snowball-calendar:panel-migrations:v1'
const MIGRATIONS: { id: string; values: Values }[] = [
  {
    // Step 7d: two days on the ball (today on top, yesterday under it as a ghost).
    id: '07d-two-days',
    values: {
      'Roll.layout.dayAngle': 155,
      'Roll.layout.sinkStart': 150,
      'Roll.layout.sinkEnd': 180,
      'Roll.feel.sensitivity': 1,
      'Content.layout.alongSpan': 0.25,
    },
  },
  {
    // Step 7e: tomorrow sinks on the back (new back sink values default), so the front
    // goes back to 150→180, and the mound (now never seen) is off.
    id: '07e-one-ghost',
    values: {
      'Roll.layout.sinkStart': 150,
      'Roll.layout.sinkEnd': 180,
      'Roll.snow mound.mound': false,
    },
  },
]

function migrateSaved() {
  try {
    const done = new Set<string>(JSON.parse(localStorage.getItem(MIGRATIONS_KEY) ?? '[]'))
    const pending = MIGRATIONS.filter((m) => !done.has(m.id))
    if (!pending.length) return
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const saved = JSON.parse(raw) as Values
      for (const m of pending) Object.assign(saved, m.values)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
    }
    // Also marked when there's no preset yet: the new code defaults already apply then.
    pending.forEach((m) => done.add(m.id))
    localStorage.setItem(MIGRATIONS_KEY, JSON.stringify([...done]))
  } catch {
    // A broken preset is left alone.
  }
}
migrateSaved()

function readSaved(): Values | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Values) : null
  } catch {
    return null
  }
}

/** Current editable values, keyed by Leva path. */
function currentValues(): Values {
  const out: Values = {}
  const data = levaStore.getData() as Record<string, { type?: string; value?: unknown }>
  for (const [path, entry] of Object.entries(data)) {
    if (!entry || !('value' in entry) || SKIPPED_TYPES.has(entry.type ?? '') || IGNORED.has(path)) continue
    out[path] = entry.value
  }
  return out
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Set values on the panel without recording them as an edit. */
function apply(values: Values) {
  const present = currentValues()
  const changes: Values = {}
  for (const [path, v] of Object.entries(values)) if (path in present && !same(present[path], v)) changes[path] = v
  if (Object.keys(changes).length > 0) {
    applying = true
    try {
      levaStore.set(changes, false)
    } finally {
      applying = false
    }
  }
  last = currentValues()
}

/** Remember the code default of controls seen for the first time, and apply their saved value. */
function hydrate(now: Values) {
  const saved = readSaved()
  const fresh: Values = {}
  let any = false
  for (const path of Object.keys(now)) {
    if (hydrated.has(path)) continue
    hydrated.add(path)
    any = true
    defaults[path] = now[path]
    if (saved && path in saved && !same(saved[path], now[path])) fresh[path] = saved[path]
  }
  if (Object.keys(fresh).length) apply(fresh)
  return any
}

/** Called on every store change. */
function onStoreChange() {
  if (applying) return
  const before = last
  const now = currentValues()
  const edited = Object.keys(now).some((p) => p in before && !same(before[p], now[p]))
  const appeared = hydrate(now)
  const current = appeared ? currentValues() : now

  if (edited) {
    if (!burstOpen) {
      // A new edit starts: the current history step is the state just before it.
      history = history.slice(0, index + 1)
      history[index] = { ...history[index], ...before }
      burstOpen = true
      emit()
    }
    clearTimeout(timer)
    timer = setTimeout(closeBurst, GROUP_MS)
  } else if (appeared) {
    // Only new controls: fold them into the current step.
    history[index] = { ...history[index], ...current }
  }
  last = current
}

function closeBurst() {
  clearTimeout(timer)
  if (!burstOpen) return
  burstOpen = false
  history.push(currentValues())
  if (history.length > LIMIT) history.shift()
  index = history.length - 1
  emit()
}

function jump(to: number) {
  closeBurst() // don't lose an edit that's still being grouped
  if (to < 0 || to >= history.length) return
  index = to
  apply(history[index])
  emit()
}

export const panelHistory = {
  undo: () => jump(index - 1),
  redo: () => jump(index + 1),
  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(currentValues()))
    savedAt = Date.now()
    emit()
  },
  /** Back to code defaults and forget the saved values (undoable). */
  reset() {
    closeBurst()
    localStorage.removeItem(STORAGE_KEY)
    const before = currentValues()
    apply(defaults)
    if (!same(before, last)) {
      history = history.slice(0, index + 1)
      history.push(last)
      index = history.length - 1
    }
    emit()
  },
  /** Current values as JSON (for sharing a preset). */
  toJSON: () => JSON.stringify(currentValues(), null, 2),
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  getSnapshot: () => snapshot,
}

if (import.meta.env.DEV) (window as unknown as { __panel: typeof panelHistory }).__panel = panelHistory

// Start from whatever is already in the panel (controls may exist before this module loads,
// e.g. after a hot reload), so the very first edit can be undone.
last = currentValues()
hydrate(last)
history = [last]
const unsubscribe = levaStore.useStore.subscribe(onStoreChange)
emit()

// Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl/Cmd+Y, Ctrl/Cmd+S, except while typing in a field (native undo there).
function onKeyDown(e: KeyboardEvent) {
  const target = e.target as HTMLElement | null
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
  if (!(e.ctrlKey || e.metaKey)) return
  const key = e.key.toLowerCase()
  if (key === 'z' && !e.shiftKey) panelHistory.undo()
  else if ((key === 'z' && e.shiftKey) || key === 'y') panelHistory.redo()
  else if (key === 's') panelHistory.save()
  else return
  e.preventDefault()
}
window.addEventListener('keydown', onKeyDown)

// On hot reload, drop this copy's listeners so only the new one records.
import.meta.hot?.dispose(() => {
  unsubscribe()
  window.removeEventListener('keydown', onKeyDown)
  clearTimeout(timer)
})
