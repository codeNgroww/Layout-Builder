import type { BuilderServices } from '../state/BuilderContext'
import type { Block, BlockId, Layout } from '../types/block'
import { createBlock } from '../utils/layout'

/** A large layout for profiling: rows of text, buttons and images, some in containers. */
export function createStressLayout(count: number): Layout {
  const blocks: Record<BlockId, Block> = {}
  const rootIds: BlockId[] = []
  let container: BlockId | null = null

  for (let index = 0; index < count; index += 1) {
    if (index % 10 === 0) {
      const block = createBlock('container')
      blocks[block.id] = block
      rootIds.push(block.id)
      container = block.id
      continue
    }
    const parentId = index % 10 < 5 ? container : null
    const type = index % 3 === 0 ? 'button' : 'text'
    const block = { ...createBlock(type, parentId), span: 6 }
    blocks[block.id] = block
    const parent = parentId === null ? undefined : blocks[parentId]
    if (parent) blocks[parent.id] = { ...parent, childIds: [...parent.childIds, block.id] }
    else rootIds.push(block.id)
  }
  return { rootIds, blocks }
}

/** Development only: `?stress=1000` opens the builder with that many blocks. */
export function applyStressParameter({ builder }: BuilderServices): void {
  const count = Number(new URLSearchParams(location.search).get('stress'))
  if (count > 0) builder.actions.replace(createStressLayout(Math.min(count, 2000)))
}
