import { BLOCK_DEFINITIONS, getFields } from '../config/blockDefinitions'
import { GRID_COLUMNS, MAX_BLOCKS, MAX_CONTAINER_DEPTH } from '../config/limits'
import type { Block, BlockId, BlockType, Layout, ParentId, PropValue } from '../types/block'
import { clamp, createId, insertAt } from './helpers'
import { parseField } from './sanitize'

/*
 * Pure operations on the layout tree. Each returns a new layout, or the same
 * reference when nothing changed, which callers use to skip history and renders.
 */

export const EMPTY_LAYOUT: Layout = { rootIds: [], blocks: {} }

export function countBlocks(layout: Layout): number {
  return Object.keys(layout.blocks).length
}

export function getChildIds(layout: Layout, parentId: ParentId): readonly BlockId[] {
  if (parentId === null) return layout.rootIds
  return layout.blocks[parentId]?.childIds ?? []
}

export function createBlock(type: BlockType, parentId: ParentId = null): Block {
  const props = Object.fromEntries(getFields(type).map(([key, field]) => [key, field.default]))
  const { defaultSpan } = BLOCK_DEFINITIONS[type]
  return {
    id: createId(),
    type,
    parentId,
    span: defaultSpan,
    props,
    childIds: [],
  } as unknown as Block
}

/** Number of containers enclosing a child of `parentId`. */
export function getDepth(layout: Layout, parentId: ParentId): number {
  let depth = 0
  for (let id = parentId; id !== null; id = layout.blocks[id]?.parentId ?? null) depth += 1
  return depth
}

/** Levels of container in a subtree: 0 for a leaf, 1 for a container of leaves. */
function getContainerHeight(layout: Layout, id: BlockId): number {
  const block = layout.blocks[id]
  if (block?.type !== 'container') return 0
  return 1 + Math.max(0, ...block.childIds.map((childId) => getContainerHeight(layout, childId)))
}

function getSubtreeIds(layout: Layout, id: BlockId): BlockId[] {
  const childIds = layout.blocks[id]?.childIds ?? []
  return [id, ...childIds.flatMap((childId) => getSubtreeIds(layout, childId))]
}

export function isWithin(layout: Layout, id: ParentId, ancestorId: BlockId): boolean {
  for (let current = id; current !== null; current = layout.blocks[current]?.parentId ?? null) {
    if (current === ancestorId) return true
  }
  return false
}

function isValidParent(layout: Layout, parentId: ParentId): boolean {
  return parentId === null || layout.blocks[parentId]?.type === 'container'
}

export function canInsert(layout: Layout, type: BlockType, parentId: ParentId): boolean {
  const height = type === 'container' ? 1 : 0
  return (
    isValidParent(layout, parentId) && getDepth(layout, parentId) + height <= MAX_CONTAINER_DEPTH
  )
}

export function canMove(layout: Layout, id: BlockId, parentId: ParentId): boolean {
  return (
    layout.blocks[id] !== undefined &&
    isValidParent(layout, parentId) &&
    !isWithin(layout, parentId, id) &&
    getDepth(layout, parentId) + getContainerHeight(layout, id) <= MAX_CONTAINER_DEPTH
  )
}

function withChildIds(layout: Layout, parentId: ParentId, childIds: readonly BlockId[]): Layout {
  if (parentId === null) return { ...layout, rootIds: childIds }
  const parent = layout.blocks[parentId]
  if (!parent) return layout
  return { ...layout, blocks: { ...layout.blocks, [parentId]: { ...parent, childIds } } }
}

export function insertBlock(layout: Layout, block: Block, index: number): Layout {
  if (!canInsert(layout, block.type, block.parentId) || countBlocks(layout) >= MAX_BLOCKS) {
    return layout
  }
  const next = { ...layout, blocks: { ...layout.blocks, [block.id]: block } }
  const siblings = getChildIds(layout, block.parentId)
  return withChildIds(next, block.parentId, insertAt(siblings, index, block.id))
}

/** `index` refers to the target list as it is before the block is taken out. */
export function moveBlock(layout: Layout, id: BlockId, parentId: ParentId, index: number): Layout {
  const block = layout.blocks[id]
  if (!block || !canMove(layout, id, parentId)) return layout

  const source = getChildIds(layout, block.parentId)
  const from = source.indexOf(id)
  const without = source.filter((childId) => childId !== id)

  if (block.parentId === parentId) {
    const to = clamp(index > from ? index - 1 : index, 0, without.length)
    return to === from ? layout : withChildIds(layout, parentId, insertAt(without, to, id))
  }
  const detached = withChildIds(layout, block.parentId, without)
  const reparented: Layout = {
    ...detached,
    blocks: { ...detached.blocks, [id]: { ...block, parentId } },
  }
  return withChildIds(reparented, parentId, insertAt(getChildIds(reparented, parentId), index, id))
}

export function removeBlock(layout: Layout, id: BlockId): Layout {
  const block = layout.blocks[id]
  if (!block) return layout
  const siblings = getChildIds(layout, block.parentId).filter((childId) => childId !== id)
  const next = withChildIds(layout, block.parentId, siblings)
  const blocks = { ...next.blocks }
  for (const removedId of getSubtreeIds(layout, id)) delete blocks[removedId]
  return { ...next, blocks }
}

/** Copies a block and everything inside it, placing the copy right after the original. */
export function duplicateBlock(
  layout: Layout,
  id: BlockId,
): { layout: Layout; newId: BlockId | null } {
  const original = layout.blocks[id]
  if (!original) return { layout, newId: null }
  const subtree = getSubtreeIds(layout, id)
  if (countBlocks(layout) + subtree.length > MAX_BLOCKS) return { layout, newId: null }

  const idMap = new Map(subtree.map((oldId) => [oldId, createId()]))
  const mapId = (oldId: BlockId) => idMap.get(oldId) ?? oldId
  const blocks = { ...layout.blocks }
  for (const oldId of subtree) {
    const block = layout.blocks[oldId]
    if (!block) continue
    blocks[mapId(oldId)] = {
      ...block,
      id: mapId(oldId),
      parentId: block.parentId === null ? null : mapId(block.parentId),
      childIds: block.childIds.map(mapId),
    }
  }
  const newId = mapId(id)
  const siblings = getChildIds(layout, original.parentId)
  return {
    layout: withChildIds(
      { ...layout, blocks },
      original.parentId,
      insertAt(siblings, siblings.indexOf(id) + 1, newId),
    ),
    newId,
  }
}

/** Invalid keys and values are ignored, so the layout never holds unsafe data. */
export function updateProp(layout: Layout, id: BlockId, key: string, raw: PropValue): Layout {
  const block = layout.blocks[id]
  const field = block && getFields(block.type).find(([name]) => name === key)?.[1]
  if (!block || !field) return layout
  const result = parseField(field, raw)
  if (!result.ok || Reflect.get(block.props, key) === result.value) return layout
  const updated = { ...block, props: { ...block.props, [key]: result.value } } as Block
  return { ...layout, blocks: { ...layout.blocks, [id]: updated } }
}

export function updateSpan(layout: Layout, id: BlockId, rawSpan: number): Layout {
  const block = layout.blocks[id]
  if (!block || !Number.isFinite(rawSpan)) return layout
  const span = clamp(Math.round(rawSpan), 1, GRID_COLUMNS)
  if (span === block.span) return layout
  return { ...layout, blocks: { ...layout.blocks, [id]: { ...block, span } } }
}
