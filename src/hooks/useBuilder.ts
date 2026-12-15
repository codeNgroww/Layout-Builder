import { useServices } from '../state/BuilderContext'
import type { BuilderActions, BuilderState } from '../state/builderStore'
import { useStore } from '../state/createStore'
import type { Block, BlockId, ParentId } from '../types/block'
import { countBlocks, getChildIds } from '../utils/layout'

function useBuilderState<S>(selector: (state: BuilderState) => S): S {
  return useStore(useServices().builder, selector)
}

/** Stable for the lifetime of the app, so handlers can use it freely. */
export function useBuilderActions(): BuilderActions {
  return useServices().builder.actions
}

/** Undefined for the moment between a block's removal and its unmount. */
export function useBlock(id: BlockId): Block | undefined {
  return useBuilderState((state) => state.layout.blocks[id])
}

export function useChildIds(parentId: ParentId): readonly BlockId[] {
  return useBuilderState((state) => getChildIds(state.layout, parentId))
}

export function useIsSelected(id: BlockId): boolean {
  return useBuilderState((state) => state.selectedId === id)
}

export function useSelectedBlock(): Block | null {
  return useBuilderState((state) =>
    state.selectedId === null ? null : (state.layout.blocks[state.selectedId] ?? null),
  )
}

export function useBlockCount(): number {
  return useBuilderState((state) => countBlocks(state.layout))
}

export function useHistoryStatus(): { canUndo: boolean; canRedo: boolean; isDirty: boolean } {
  return {
    canUndo: useBuilderState((state) => state.past.length > 0),
    canRedo: useBuilderState((state) => state.future.length > 0),
    isDirty: useBuilderState((state) => state.layout !== state.saved),
  }
}
