import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { panelHistory, type Toast } from './panelHistory'

/**
 * Buttons shown in the Leva title bar.
 * Row 1: undo, redo, Save (dot = unsaved changes; "Copy JSON" in a build), reset to last save.
 * Row 2: presets dropdown, "Save as…" (dev only).
 */
export function PanelToolbar({ onClose }: { onClose?: () => void }) {
  const s = useSyncExternalStore(panelHistory.subscribe, panelHistory.getSnapshot)
  const [naming, setNaming] = useState(false)

  return (
    <div className="panel-toolbar">
      <div className="panel-toolbar__row">
        <ToolButton title="Undo (Ctrl+Z)" disabled={!s.canUndo} onClick={panelHistory.undo}>
          ↶
        </ToolButton>
        <ToolButton title="Redo (Ctrl+Shift+Z)" disabled={!s.canRedo} onClick={panelHistory.redo}>
          ↷
        </ToolButton>
        {s.canWrite ? (
          <ToolButton
            title={`Save every value to src/settings/panel.json (Ctrl+S)${s.dirty ? ' (unsaved changes)' : ''}`}
            disabled={s.saving}
            onClick={() => void panelHistory.save()}
            wide
          >
            Save{s.dirty && <span className="panel-dot" aria-label="unsaved changes" />}
          </ToolButton>
        ) : (
          <ToolButton title="Copy every value as JSON (for src/settings/panel.json)" onClick={() => void panelHistory.save()} wide>
            Copy JSON
          </ToolButton>
        )}
        <ToolButton title="Back to the last save (undoable)" disabled={!s.dirty} onClick={panelHistory.reset}>
          ⟲
        </ToolButton>
        {onClose && (
          <ToolButton title="Hide the debug panel" onClick={onClose}>
            ✕
          </ToolButton>
        )}
      </div>
      <div className="panel-toolbar__row">
        {naming && s.canWrite ? (
          <PresetNamer onDone={() => setNaming(false)} />
        ) : (
          <>
            <select
              className="panel-select"
              value=""
              title="Load a preset into the panel"
              disabled={s.presets.length === 0}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                if (e.target.value) panelHistory.loadPreset(e.target.value)
              }}
            >
              <option value="">{s.presets.length ? 'Load preset…' : 'No presets'}</option>
              {s.presets.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            {s.canWrite && (
              <ToolButton title="Save every value as a named preset in src/settings/presets/" onClick={() => setNaming(true)}>
                Save as…
              </ToolButton>
            )}
          </>
        )}
      </div>
      <PanelToast toast={s.toast} />
    </div>
  )
}

/** Inline "Save as…": a name field, then (if the name is taken) Replace / Cancel. */
function PresetNamer({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('')
  const [taken, setTaken] = useState(false)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => input.current?.focus(), [])

  const submit = async (overwrite: boolean) => {
    if (!name.trim() || busy) return
    setBusy(true)
    const result = await panelHistory.saveAs(name, overwrite)
    setBusy(false)
    if (result === 'exists') setTaken(true)
    else if (result === 'saved') onDone()
  }

  if (taken)
    return (
      <>
        <span className="panel-question">Replace “{name.trim()}”?</span>
        <ToolButton title="Overwrite the existing preset" disabled={busy} onClick={() => void submit(true)}>
          Replace
        </ToolButton>
        <ToolButton title="Keep the existing preset" onClick={() => setTaken(false)}>
          ✕
        </ToolButton>
      </>
    )
  return (
    <>
      <input
        ref={input}
        className="panel-input"
        placeholder="Preset name"
        value={name}
        maxLength={48}
        enterKeyHint="done"
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Enter') void submit(false)
          else if (e.key === 'Escape') onDone()
        }}
      />
      <ToolButton title="Save the preset" disabled={!name.trim() || busy} onClick={() => void submit(false)}>
        Save
      </ToolButton>
      <ToolButton title="Cancel" onClick={onDone}>
        ✕
      </ToolButton>
    </>
  )
}

/** Confirms each save (or shows the error) for a few seconds, bottom centre of the screen. */
function PanelToast({ toast }: { toast: Toast | null }) {
  const [shown, setShown] = useState<Toast | null>(null)
  useEffect(() => {
    if (!toast) return
    setShown(toast)
    const t = setTimeout(() => setShown(null), toast.error ? 6000 : 2500)
    return () => clearTimeout(t)
  }, [toast])
  if (!shown) return null
  return createPortal(
    <div
      key={shown.id}
      className={shown.error ? 'panel-toast panel-toast--error' : 'panel-toast'}
      role={shown.error ? 'alert' : 'status'}
      onClick={() => setShown(null)}
    >
      {shown.text}
    </div>,
    document.body,
  )
}

function ToolButton({
  children,
  title,
  disabled,
  wide,
  onClick,
}: {
  children: ReactNode
  title: string
  disabled?: boolean
  wide?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={wide ? 'panel-btn panel-btn--wide' : 'panel-btn'}
      title={title}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
    >
      {children}
    </button>
  )
}
