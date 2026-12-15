import { memo } from 'react'
import type { Block } from '../../types/block'
import { ButtonBlock } from './ButtonBlock'
import { ContainerBlock } from './ContainerBlock'
import { ImageBlock } from './ImageBlock'
import { TextBlock } from './TextBlock'

/** Memoized on the block object, so selecting a block does not render its content. */
export const BlockContent = memo(function BlockContent({ block }: { block: Block }) {
  switch (block.type) {
    case 'text':
      return <TextBlock {...block.props} />
    case 'image':
      return <ImageBlock {...block.props} />
    case 'button':
      return <ButtonBlock {...block.props} />
    case 'container':
      return <ContainerBlock id={block.id} {...block.props} />
  }
})
