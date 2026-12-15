import { getFields } from '../config/blockDefinitions'
import type { BlockId, BlockType, Layout, PropValue } from '../types/block'

export const LAYOUT_FORMAT = 'dnd-builder'
export const LAYOUT_VERSION = 1

export interface SerializedBlock {
  id: BlockId
  type: BlockType
  span: number
  props: Record<string, PropValue>
  children?: SerializedBlock[]
}

export interface SerializedLayout {
  format: typeof LAYOUT_FORMAT
  version: typeof LAYOUT_VERSION
  blocks: SerializedBlock[]
}

/**
 * Nested rather than normalized: a tree cannot describe cycles or orphans.
 * Only properties named in the schema are written out.
 */
function serializeBlocks(layout: Layout, ids: readonly BlockId[]): SerializedBlock[] {
  return ids.flatMap((id) => {
    const block = layout.blocks[id]
    if (!block) return []
    const props = Object.fromEntries(
      getFields(block.type).map(([key]) => [key, Reflect.get(block.props, key) as PropValue]),
    )
    const base = { id, type: block.type, span: block.span, props }
    return block.type === 'container'
      ? { ...base, children: serializeBlocks(layout, block.childIds) }
      : base
  })
}

export function serializeLayout(layout: Layout): string {
  const document: SerializedLayout = {
    format: LAYOUT_FORMAT,
    version: LAYOUT_VERSION,
    blocks: serializeBlocks(layout, layout.rootIds),
  }
  return JSON.stringify(document, null, 2)
}
