import { createStore } from '../state/createStore'
import type { BlockId, BlockType, ParentId } from '../types/block'

export type DragSource =
  { kind: 'new'; type: BlockType } | { kind: 'move'; type: BlockType; id: BlockId }

/** Screen-space box, in CSS pixels. */
export interface Box {
  left: number
  top: number
  width: number
  height: number
}

export interface DropTarget {
  parentId: ParentId
  index: number
  shape: 'line' | 'area'
  box: Box
}

export interface DragState {
  source: DragSource
  target: DropTarget | null
}

/**
 * Drag state lives apart from the layout, and only DragLayer subscribes to it.
 * That is what keeps blocks from rendering while something is dragged.
 */
export function createDragStore() {
  return createStore<DragState | null>(null)
}

export type DragStore = ReturnType<typeof createDragStore>
