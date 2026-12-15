import { type CSSProperties, memo } from 'react'
import { ROOT_LIST } from '../dnd/findDropTarget'
import { useChildIds } from '../hooks/useBuilder'
import { useIsPreview } from '../state/EditorModeContext'
import type { ParentId } from '../types/block'
import { Block } from './Block'

interface BlockListProps {
  parentId: ParentId
  gap?: number
}

/** Renders one level of the tree; containers render another inside themselves. */
export const BlockList = memo(function BlockList({ parentId, gap }: BlockListProps) {
  const childIds = useChildIds(parentId)
  const isPreview = useIsPreview()
  const isEmptyContainer = parentId !== null && childIds.length === 0

  return (
    <div
      className="block-list"
      data-list-id={parentId ?? ROOT_LIST}
      style={gap === undefined ? undefined : ({ '--gap': `${gap}px` } as CSSProperties)}
    >
      {childIds.map((id) => (
        <Block key={id} id={id} />
      ))}
      {isEmptyContainer && !isPreview && <p className="empty-container">Drop blocks here</p>}
    </div>
  )
})
