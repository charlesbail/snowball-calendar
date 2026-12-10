import { levaStore } from 'leva'
import { canWrite, panel, presets as filePresets } from 'virtual:panel-settings'
import { formatSettings } from './formatSettings'

/**
 * Save / undo / redo / presets for every value in the Leva debug panel.
 *
 * - The settings live in `src/settings/panel.json` (see vite/settingsPlugin.ts) and are
 *   applied to every control as it mounts, so they are the app's defaults on every device.
 * - Save writes all current values to that file through the dev server. In a build (no dev
 *   server) it copies the JSON to the clipboard instead. Nothing is kept in the browser.
 * - Reset goes back to the last save (undoable). It never touches the files.
 * - Presets: "Save as…" writes `src/settings/presets/<name>.json`; loading one puts its values
 *   in the panel (undoable) and Save then makes them the main settings.
 * - Undo / redo step through a history of edits. Edits made in a quick burst (dragging a
 *   slider) are grouped into one step.
 */

type Values = Record<string, unknown>
export type Toast = { id: number; text: string; error?: boolean }

const SAVE_URL = '/__settings/save'
const SETTINGS_FILE = 'src/settings/panel.json'
const GROUP_MS = 400
const LIMIT = 100
/** Values that change by themselves and shouldn't be saved or undone. */
const IGNORED = new Set(['Roll.navigate.go to'])
const SKIPPED_TYPES = new Set(['BUTTON', 'BUTTON_GROUP', 'MONITOR'])

/** The values in panel.json as of the last save (or page load). */
// Hot reload: this module isn't an HMR boundary, so Vite re-runs it without calling its
// dispose. The previous copy leaves its state and cleanup on window: stop its listeners and
// keep what it knew (the virtual module stays cached in the browser, so it would still hold
// the values from page load).
type HotState = { saved: Values; presets: Record<string, Values>; cleanup: () => void }
const hotHolder = window as unknown as { __panelHot?: HotState }
const prev = import.meta.hot ? hotHolder.__panelHot : undefined
prev?.cleanup()
let saved: Values = prev?.saved ?? sorted(panel)
const presets: Record<string, Values> = prev?.presets ?? { ...filePresets }
const hydrated = new Set<string>()
/** Values as of the previous store change, so every edit knows what it replaced. */
let last: Values = {}
let history: Values[] = [{}]
let index = 0
let applying = false
let burstOpen = false
let saving = false
let timer: ReturnType<typeof setTimeout> | undefined
let toastId = 0

const listeners = new Set<() => void>()
let snapshot = {
  canUndo: false,
  canRedo: false,
  dirty: false,
  saving: false,
  canWrite,
  presets: Object.keys(presets).sort(),
  toast: null as Toast | null,
}
const emit = (patch: Partial<typeof snapshot> = {}) => {
  snapshot = {
    ...snapshot,
    canUndo: index > 0 || burstOpen,
    canRedo: !burstOpen && index < history.length - 1,
    dirty: !same(sorted(currentValues()), sorted(saved)),
    saving,
    presets: Object.keys(presets).sort(),
    ...patch,
  }
  listeners.forEach((l) => l())
}
const toast = (text: string, error = false) => emit({ toast: { id: ++toastId, text, error } })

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

/** Slider steps leave float noise (0.08999999999999997); 12 digits keeps the file readable. */
function round(v: unknown): unknown {
  if (typeof v === 'number') return Number(v.toPrecision(12))
  if (Array.isArray(v)) return v.map(round)
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, round(x)]))
  return v
}
/** Sorted keys and rounded numbers: exactly what Save writes. */
function sorted(v: Values): Values {
  return Object.fromEntries(Object.keys(v).sort().map((k) => [k, round(v[k])]))
}
function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b)
}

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

/** Apply values as one undoable step (reset, loading a preset). */
function applyAsEdit(values: Values) {
  closeBurst()
  const before = currentValues()
  apply(values)
  if (!same(before, last)) {
    history = history.slice(0, index + 1)
    history.push(last)
    if (history.length > LIMIT) history.shift()
    index = history.length - 1
  }
  emit()
}

/** Controls seen for the first time take their value from panel.json. */
function hydrate(now: Values) {
  const fresh: Values = {}
  let any = false
  for (const path of Object.keys(now)) {
    if (hydrated.has(path)) continue
    hydrated.add(path)
    any = true
    if (path in saved && !same(saved[path], now[path])) fresh[path] = saved[path]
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
    }
    clearTimeout(timer)
    timer = setTimeout(closeBurst, GROUP_MS)
  } else if (appeared) {
    // Only new controls: fold them into the current step.
    history[index] = { ...history[index], ...current }
  }
  last = current
  if (edited || appeared) emit()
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

type SaveReply = { ok?: boolean; file?: string; name?: string; error?: string; exists?: boolean }

async function post(body: Values): Promise<{ status: number; reply: SaveReply }> {
  const res = await fetch(SAVE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  let reply: SaveReply = {}
  try {
    reply = await res.json()
  } catch {
    reply = { error: `${res.status} ${res.statusText}` }
  }
  return { status: res.status, reply }
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return
  } catch {
    // Fallback for browsers without the async clipboard (or without permission).
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
    document.body.appendChild(area)
    area.select()
    area.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    area.remove()
    if (!ok) throw new Error('Clipboard not available')
  }
}

const toJSON = () => formatSettings(sorted(currentValues()))

export const panelHistory = {
  undo: () => jump(index - 1),
  redo: () => jump(index + 1),
  /** Write every value to src/settings/panel.json (dev), or copy the JSON (build). */
  async save() {
    closeBurst()
    if (!canWrite) {
      try {
        await copyText(toJSON())
        toast('Copied the settings JSON')
      } catch (e) {
        toast(`Copy failed: ${(e as Error).message}`, true)
      }
      return
    }
    if (saving) return
    saving = true
    emit()
    const values = sorted(currentValues())
    try {
      const { status, reply } = await post({ values })
      if (status !== 200 || !reply.ok) throw new Error(reply.error ?? `Error ${status}`)
      saved = values
      saving = false
      toast(`Saved to ${reply.file ?? SETTINGS_FILE}`)
    } catch (e) {
      saving = false
      toast(`Not saved: ${(e as Error).message}`, true)
    }
  },
  /**
   * Write the current values as a named preset. Returns 'exists' (nothing written) when the
   * name is taken and `overwrite` isn't set, so the toolbar can ask first.
   */
  async saveAs(name: string, overwrite = false): Promise<'saved' | 'exists' | 'error'> {
    if (!canWrite) return 'error'
    closeBurst()
    const values = sorted(currentValues())
    try {
      const { status, reply } = await post({ values, name, overwrite })
      if (reply.exists) return 'exists'
      if (status !== 200 || !reply.ok || !reply.name) throw new Error(reply.error ?? `Error ${status}`)
      presets[reply.name] = values
      toast(`Saved preset to ${reply.file}`)
      return 'saved'
    } catch (e) {
      toast(`Preset not saved: ${(e as Error).message}`, true)
      return 'error'
    }
  },
  /** Put a preset's values in the panel (undoable). Save makes them the main settings. */
  loadPreset(name: string) {
    const values = presets[name]
    if (!values) return
    applyAsEdit(values)
    toast(`Loaded preset "${name}" (Save to keep it)`)
  },
  /** Back to the last save (undoable). */
  reset() {
    applyAsEdit(saved)
  },
  /** Current values in the format of panel.json. */
  toJSON,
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
if (prev) Object.keys(last).forEach((p) => hydrated.add(p)) // keep unsaved edits on hot reload
else hydrate(last)
history = [last]
const unsubscribe = levaStore.useStore.subscribe(onStoreChange)
emit()

// Ctrl/Cmd+S saves from anywhere (a focused field is blurred first, so Leva commits a typed
// value). Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl/Cmd+Y undo / redo, except while typing in a text
// field (native undo there).
function onKeyDown(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey)) return
  const key = e.key.toLowerCase()
  if (key === 's') {
    e.preventDefault()
    const active = document.activeElement as HTMLElement | null
    active?.blur()
    setTimeout(() => void panelHistory.save(), 0)
    return
  }
  const target = e.target as HTMLElement | null
  const typing =
    target?.isContentEditable ||
    target?.tagName === 'TEXTAREA' ||
    (target?.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'button'].includes((target as HTMLInputElement).type))
  if (typing) return
  if (key === 'z' && !e.shiftKey) panelHistory.undo()
  else if ((key === 'z' && e.shiftKey) || key === 'y') panelHistory.redo()
  else return
  e.preventDefault()
}
window.addEventListener('keydown', onKeyDown)

if (import.meta.hot) {
  hotHolder.__panelHot = {
    get saved() {
      return saved
    },
    presets,
    cleanup() {
      unsubscribe()
      window.removeEventListener('keydown', onKeyDown)
      clearTimeout(timer)
    },
  }
}
