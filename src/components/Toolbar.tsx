import { memo } from 'react'
import { useBlockCount, useBuilderActions, useHistoryStatus } from '../hooks/useBuilder'
import type { Viewport } from '../types/viewport'
import { Icon } from './ui/Icon'

const VIEWPORTS: { value: Viewport; label: string }[] = [
  { value: 'desktop', label: 'Desktop width' },
  { value: 'tablet', label: 'Tablet width' },
  { value: 'mobile', label: 'Mobile width' },
]

interface ToolbarProps {
  viewport: Viewport
  onViewportChange: (viewport: Viewport) => void
  isPreview: boolean
  onPreviewChange: (isPreview: boolean) => void
  onSave: () => void
  onReload: () => void
  onImport: () => void
  onExport: () => void
  onClear: () => void
}

export const Toolbar = memo(function Toolbar(props: ToolbarProps) {
  const { viewport, onViewportChange, isPreview, onPreviewChange } = props
  const { undo, redo } = useBuilderActions()
  const { canUndo, canRedo, isDirty } = useHistoryStatus()
  const blockCount = useBlockCount()

  return (
    <header className="toolbar">
      <div className="toolbar__title">
        <h1>Layout Builder</h1>
        <p>
          {blockCount} {blockCount === 1 ? 'block' : 'blocks'}
          {isDirty && <span className="toolbar__dirty"> · Unsaved changes</span>}
        </p>
      </div>

      <div className="toolbar__group" role="group" aria-label="View">
        {VIEWPORTS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            className="button button--icon toolbar__viewport"
            aria-label={label}
            title={label}
            aria-pressed={viewport === value}
            onClick={() => onViewportChange(value)}
          >
            <Icon name={value} />
          </button>
        ))}
        <button
          type="button"
          className="button"
          aria-pressed={isPreview}
          onClick={() => onPreviewChange(!isPreview)}
        >
          Preview
        </button>
      </div>

      <div className="toolbar__group" role="group" aria-label="History">
        <button
          type="button"
          className="button button--icon"
          aria-label="Undo"
          title="Undo"
          disabled={!canUndo}
          onClick={undo}
        >
          <Icon name="undo" />
        </button>
        <button
          type="button"
          className="button button--icon"
          aria-label="Redo"
          title="Redo"
          disabled={!canRedo}
          onClick={redo}
        >
          <Icon name="redo" />
        </button>
      </div>

      <div className="toolbar__group" role="group" aria-label="Layout">
        <button
          type="button"
          className="button"
          disabled={blockCount === 0}
          onClick={props.onClear}
        >
          Clear
        </button>
        <button type="button" className="button" onClick={props.onImport}>
          Import
        </button>
        <button type="button" className="button" onClick={props.onExport}>
          Export
        </button>
        <button type="button" className="button" onClick={props.onReload}>
          Load saved
        </button>
        <button type="button" className="button button--primary" onClick={props.onSave}>
          Save
        </button>
      </div>
    </header>
  )
})
