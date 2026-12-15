import { HISTORY_LIMIT, MAX_BLOCKS, MAX_CONTAINER_DEPTH } from '../config/limits'
import type { BlockId, BlockType, Layout, ParentId, PropValue } from '../types/block'
import {
  EMPTY_LAYOUT,
  canInsert,
  canMove,
  countBlocks,
  createBlock,
  duplicateBlock,
  getChildIds,
  insertBlock,
  moveBlock,
  removeBlock,
  updateProp,
  updateSpan,
} from '../utils/layout'
import { createStore } from './createStore'

export interface BuilderState {
  /** The single source of truth for what is on the canvas. */
  readonly layout: Layout
  readonly past: readonly Layout[]
  readonly future: readonly Layout[]
  readonly selectedId: BlockId | null
  /** The layout as last saved or loaded; `layout !== saved` means unsaved changes. */
  readonly saved: Layout
}

/** A failure message for the user, or null on success. */
export type ActionError = string | null

export const DEPTH_ERROR = `Containers can only be nested ${MAX_CONTAINER_DEPTH} levels deep.`
const FULL_ERROR = `A layout can hold up to ${MAX_BLOCKS} blocks.`

/** Edits to one field within this window undo as a single step. */
const COALESCE_MS = 800

export function createBuilderStore(initial: Layout = EMPTY_LAYOUT) {
  const store = createStore<BuilderState>({
    layout: initial,
    past: [],
    future: [],
    selectedId: null,
    saved: initial,
  })
  let lastEdit = { key: '', time: 0 }

  function commit(layout: Layout, selectedId = store.get().selectedId, editKey = ''): void {
    const state = store.get()
    if (layout === state.layout) return
    const now = Date.now()
    const coalesce = editKey !== '' && editKey === lastEdit.key && now - lastEdit.time < COALESCE_MS
    lastEdit = { key: editKey, time: now }
    store.set({
      ...state,
      layout,
      past: coalesce ? state.past : [...state.past, state.layout].slice(-HISTORY_LIMIT),
      future: [],
      selectedId: keepSelection(layout, selectedId),
    })
  }

  function keepSelection(layout: Layout, id: BlockId | null): BlockId | null {
    return id !== null && layout.blocks[id] ? id : null
  }

  const actions = {
    select(id: BlockId | null) {
      const state = store.get()
      const selectedId = keepSelection(state.layout, id)
      if (selectedId !== state.selectedId) store.set({ ...state, selectedId })
    },

    addAt(type: BlockType, parentId: ParentId, index: number): ActionError {
      const { layout } = store.get()
      if (countBlocks(layout) >= MAX_BLOCKS) return FULL_ERROR
      if (!canInsert(layout, type, parentId)) return DEPTH_ERROR
      const block = createBlock(type, parentId)
      commit(insertBlock(layout, block, index), block.id)
      return null
    },

    /** Adds into the selected container, after the selected block, or at the end. */
    add(type: BlockType): ActionError {
      const { layout, selectedId } = store.get()
      const selected = selectedId === null ? undefined : layout.blocks[selectedId]
      if (selected?.type === 'container' && canInsert(layout, type, selected.id)) {
        return actions.addAt(type, selected.id, selected.childIds.length)
      }
      if (selected && canInsert(layout, type, selected.parentId)) {
        const siblings = getChildIds(layout, selected.parentId)
        return actions.addAt(type, selected.parentId, siblings.indexOf(selected.id) + 1)
      }
      return actions.addAt(type, null, layout.rootIds.length)
    },

    move(id: BlockId, parentId: ParentId, index: number) {
      commit(moveBlock(store.get().layout, id, parentId, index), id)
    },

    /** Moves within the current list; the keyboard equivalent of dragging. */
    nudge(id: BlockId, offset: -1 | 1) {
      const { layout } = store.get()
      const block = layout.blocks[id]
      if (!block) return
      const index = getChildIds(layout, block.parentId).indexOf(id)
      const target = offset === 1 ? index + 2 : index - 1
      if (target >= 0) actions.move(id, block.parentId, target)
    },

    /** Moves into the container directly before the block. */
    indent(id: BlockId): ActionError {
      const { layout } = store.get()
      const block = layout.blocks[id]
      if (!block) return null
      const siblings = getChildIds(layout, block.parentId)
      const previousId = siblings[siblings.indexOf(id) - 1]
      const previous = previousId === undefined ? undefined : layout.blocks[previousId]
      if (previous?.type !== 'container') return null
      if (!canMove(layout, id, previous.id)) return DEPTH_ERROR
      actions.move(id, previous.id, previous.childIds.length)
      return null
    },

    /** Moves out of the current container, to just after it. */
    outdent(id: BlockId) {
      const { layout } = store.get()
      const parentId = layout.blocks[id]?.parentId
      const parent = parentId ? layout.blocks[parentId] : undefined
      if (!parent) return
      const index = getChildIds(layout, parent.parentId).indexOf(parent.id)
      actions.move(id, parent.parentId, index + 1)
    },

    remove(id: BlockId) {
      commit(removeBlock(store.get().layout, id))
    },

    duplicate(id: BlockId): ActionError {
      const result = duplicateBlock(store.get().layout, id)
      if (result.newId === null) return FULL_ERROR
      commit(result.layout, result.newId)
      return null
    },

    setProp(id: BlockId, key: string, value: PropValue) {
      commit(updateProp(store.get().layout, id, key, value), undefined, `${id}.${key}`)
    },

    setSpan(id: BlockId, span: number) {
      commit(updateSpan(store.get().layout, id, span), undefined, `${id}.span`)
    },

    /** Replaces the whole layout. Undoable, so no confirmation is needed. */
    replace(layout: Layout) {
      commit(layout, null)
    },

    markSaved() {
      const state = store.get()
      store.set({ ...state, saved: state.layout })
    },

    undo() {
      const state = store.get()
      const previous = state.past.at(-1)
      if (!previous) return
      lastEdit = { key: '', time: 0 }
      store.set({
        ...state,
        layout: previous,
        past: state.past.slice(0, -1),
        future: [state.layout, ...state.future],
        selectedId: keepSelection(previous, state.selectedId),
      })
    },

    redo() {
      const state = store.get()
      const next = state.future[0]
      if (!next) return
      lastEdit = { key: '', time: 0 }
      store.set({
        ...state,
        layout: next,
        past: [...state.past, state.layout],
        future: state.future.slice(1),
        selectedId: keepSelection(next, state.selectedId),
      })
    },
  }

  return { ...store, actions }
}

export type BuilderStore = ReturnType<typeof createBuilderStore>
export type BuilderActions = BuilderStore['actions']
