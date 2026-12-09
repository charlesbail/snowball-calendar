import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { panelHistory } from './panelHistory'

/** Buttons shown in the Leva title bar: undo, redo, save, reset. */
export function PanelToolbar() {
  const s = useSyncExternalStore(panelHistory.subscribe, panelHistory.getSnapshot)
  const [flash, setFlash] = useState(false)
  useEffect(() => {
    if (!s.savedAt) return
    setFlash(true)
    const t = setTimeout(() => setFlash(false), 1200)
    return () => clearTimeout(t)
  }, [s.savedAt])

  return (
    <div className="panel-toolbar">
      <ToolButton title="Undo (Ctrl+Z)" disabled={!s.canUndo} onClick={panelHistory.undo}>
        ↶
      </ToolButton>
      <ToolButton title="Redo (Ctrl+Shift+Z)" disabled={!s.canRedo} onClick={panelHistory.redo}>
        ↷
      </ToolButton>
      <ToolButton title="Save all values; they load automatically next time (Ctrl+S)" onClick={panelHistory.save} wide>
        {flash ? 'Saved ✓' : 'Save'}
      </ToolButton>
      <ToolButton
        title="Back to the code defaults and forget the saved values"
        onClick={() => {
          if (confirm('Reset every value to the code defaults and forget the saved preset?')) panelHistory.reset()
        }}
      >
        ⟲
      </ToolButton>
    </div>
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
      // The title bar is a drag zone: keep clicks on the buttons.
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
    >
      {children}
    </button>
  )
}
