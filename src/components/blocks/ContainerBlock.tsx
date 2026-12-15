import type { BlockId, ContainerProps } from '../../types/block'
import { BlockList } from '../BlockList'

interface ContainerBlockProps extends ContainerProps {
  id: BlockId
}

export function ContainerBlock({ id, background, padding, gap, radius }: ContainerBlockProps) {
  return (
    <div className="container-block" style={{ background, padding, borderRadius: radius }}>
      <BlockList parentId={id} gap={gap} />
    </div>
  )
}
