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
let history: Values[] = [{}]
let index = 0
let applying = false
let timer: ReturnType<typeof setTimeout> | undefined
let savedAt = 0

const listeners = new Set<() => void>()
let snapshot = { canUndo: false, canRedo: false, savedAt: 0, hasSaved: false }
const emit = () => {
  snapshot = {
    canUndo: index > 0,
    canRedo: index < history.length - 1,
    savedAt,
    hasSaved: readSaved() !== null,
  }
  listeners.forEach((l) => l())
}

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
  if (Object.keys(changes).length === 0) return
  applying = true
  try {
    levaStore.set(changes, false)
  } finally {
    applying = false
  }
}

/** Called on every store change: hydrate new controls, then record edits. */
function onStoreChange() {
  if (applying) return
  const now = currentValues()

  // New controls: remember their code default, then apply any saved value once.
  const saved = readSaved()
  const fresh: Values = {}
  for (const path of Object.keys(now)) {
    if (hydrated.has(path)) continue
    hydrated.add(path)
    defaults[path] = now[path]
    if (saved && path in saved) fresh[path] = saved[path]
  }
  if (Object.keys(fresh).length) apply(fresh)

  clearTimeout(timer)
  timer = setTimeout(record, GROUP_MS)
}

function record() {
  const now = currentValues()
  const top = history[index]
  const edited = Object.keys(now).some((p) => p in top && !same(top[p], now[p]))
  if (!edited) {
    // Only new controls appeared: fold them into the current step.
    history[index] = { ...top, ...now }
    return
  }
  history = history.slice(0, index + 1)
  history.push(now)
  if (history.length > LIMIT) history.shift()
  index = history.length - 1
  emit()
}

function jump(to: number) {
  clearTimeout(timer)
  record() // don't lose an edit that's still being grouped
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
    localStorage.removeItem(STORAGE_KEY)
    apply(defaults)
    clearTimeout(timer)
    record()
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

levaStore.useStore.subscribe(onStoreChange)
emit()

// Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl/Cmd+Y — except while typing in a field (native undo there).
window.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement | null
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
  if (!(e.ctrlKey || e.metaKey)) return
  const key = e.key.toLowerCase()
  if (key === 'z' && !e.shiftKey) panelHistory.undo()
  else if ((key === 'z' && e.shiftKey) || key === 'y') panelHistory.redo()
  else if (key === 's') {
    e.preventDefault()
    panelHistory.save()
  } else return
  e.preventDefault()
})
