import { focusCanvas, revealBlock } from '../dnd/elements'
import { useServices } from '../state/BuilderContext'
import type { BlockId } from '../types/block'
import { Icon } from './ui/Icon'

interface BlockControlsProps {
  id: BlockId
  label: string
}

/** Shown on the selected block only, so at most one exists at a time. */
export function BlockControls({ id, label }: BlockControlsProps) {
  const { builder, notices } = useServices()

  const handleDuplicate = () => {
    const error = builder.actions.duplicate(id)
    if (error) notices.show(error, 'error')
    else revealBlock(builder.get().selectedId, { focus: true })
  }

  const handleDelete = () => {
    builder.actions.remove(id)
    focusCanvas()
  }

  return (
    <>
      <div className="block-controls">
        <span className="block-controls__handle" data-drag-handle title="Drag to move">
          <Icon name="grip" />
          {label}
        </span>
        <button
          type="button"
          data-no-drag
          aria-label="Duplicate block"
          title="Duplicate"
          onClick={handleDuplicate}
        >
          <Icon name="duplicate" />
        </button>
        <button
          type="button"
          data-no-drag
          aria-label="Delete block"
          title="Delete"
          onClick={handleDelete}
        >
          <Icon name="trash" />
        </button>
      </div>
      <span className="resize-handle" data-resize-handle title="Drag to change width" />
    </>
  )
}
