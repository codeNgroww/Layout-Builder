import { type CSSProperties, memo } from 'react'
import { BLOCK_DEFINITIONS } from '../config/blockDefinitions'
import { useBlock, useIsSelected } from '../hooks/useBuilder'
import { useIsPreview } from '../state/EditorModeContext'
import type { BlockId } from '../types/block'
import { BlockControls } from './BlockControls'
import { BlockContent } from './blocks/BlockContent'

/**
 * Takes only an id and subscribes to its own data, so it renders only when this
 * block changes or its selection does, never because a sibling or parent did.
 */
export const Block = memo(function Block({ id }: { id: BlockId }) {
  const block = useBlock(id)
  const isSelected = useIsSelected(id)
  const isPreview = useIsPreview()
  if (!block) return null

  const style = { '--span': block.span } as CSSProperties
  if (isPreview) {
    return (
      <div className="block" data-type={block.type} style={style}>
        <BlockContent block={block} />
      </div>
    )
  }
  const { label } = BLOCK_DEFINITIONS[block.type]
  return (
    <div
      className="block"
      data-block-id={id}
      data-type={block.type}
      data-selected={isSelected}
      style={style}
      role="group"
      aria-label={isSelected ? `${label} block, selected` : `${label} block`}
      tabIndex={0}
    >
      <BlockContent block={block} />
      {isSelected && <BlockControls id={id} label={label} />}
    </div>
  )
})
