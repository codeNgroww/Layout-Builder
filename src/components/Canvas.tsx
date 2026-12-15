import { memo } from 'react'
import { GRID_COLUMNS } from '../config/limits'
import { useChildIds } from '../hooks/useBuilder'
import { useCanvasInteractions } from '../hooks/useCanvasInteractions'
import { PreviewContext } from '../state/EditorModeContext'
import type { Viewport } from '../types/viewport'
import { BlockList } from './BlockList'

interface CanvasProps {
  viewport: Viewport
  isPreview: boolean
}

export const Canvas = memo(function Canvas({ viewport, isPreview }: CanvasProps) {
  const interactions = useCanvasInteractions()

  return (
    <PreviewContext value={isPreview}>
      <main
        className="canvas"
        data-canvas
        data-mode={isPreview ? 'preview' : 'edit'}
        tabIndex={-1}
        aria-label={isPreview ? 'Preview' : 'Canvas'}
        {...(isPreview ? undefined : interactions)}
      >
        <div className="page" data-viewport={viewport}>
          <GridGuides />
          <BlockList parentId={null} />
          <EmptyCanvas isPreview={isPreview} />
        </div>
      </main>
    </PreviewContext>
  )
})

/** Column guides, shown by CSS while dragging or resizing. */
function GridGuides() {
  return (
    <div className="grid-guides" aria-hidden="true">
      {Array.from({ length: GRID_COLUMNS }, (_, column) => (
        <span key={column} />
      ))}
    </div>
  )
}

function EmptyCanvas({ isPreview }: { isPreview: boolean }) {
  const isEmpty = useChildIds(null).length === 0
  if (!isEmpty) return null
  return (
    <div className="empty-canvas">
      <h2>{isPreview ? 'Nothing to preview yet' : 'Start your layout'}</h2>
      <p>
        {isPreview
          ? 'Go back to editing and add a block.'
          : 'Drag a block here, or click one to add it.'}
      </p>
    </div>
  )
}
