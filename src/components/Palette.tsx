import { memo } from 'react'
import { BLOCK_DEFINITIONS, BLOCK_TYPES } from '../config/blockDefinitions'
import { revealBlock } from '../dnd/elements'
import { useBlockDrag } from '../hooks/useBlockDrag'
import { useServices } from '../state/BuilderContext'
import type { BlockType } from '../types/block'
import { Icon } from './ui/Icon'

export const Palette = memo(function Palette() {
  const { builder, notices } = useServices()
  const beginDrag = useBlockDrag()

  const handleAdd = (type: BlockType) => {
    const error = builder.actions.add(type)
    if (error) notices.show(error, 'error')
    else revealBlock(builder.get().selectedId)
  }

  return (
    <aside className="palette" aria-label="Blocks">
      <h2 className="panel-title">Blocks</h2>
      <ul className="palette__list">
        {BLOCK_TYPES.map((type) => (
          <li key={type}>
            <button
              type="button"
              className="palette__item"
              onPointerDown={(event) => beginDrag(event, { kind: 'new', type })}
              onClick={() => handleAdd(type)}
            >
              <Icon name={type} />
              <span>
                <strong>{BLOCK_DEFINITIONS[type].label}</strong>
                <small>{BLOCK_DEFINITIONS[type].description}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <dl className="palette__help">
        <dt>Keyboard</dt>
        <dd>
          <kbd>Alt</kbd> <kbd>↑</kbd> <kbd>↓</kbd> move the focused block
        </dd>
        <dd>
          <kbd>Alt</kbd> <kbd>→</kbd> <kbd>←</kbd> into or out of a container
        </dd>
        <dd>
          <kbd>Delete</kbd> removes it
        </dd>
      </dl>
    </aside>
  )
})
