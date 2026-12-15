import { BLOCK_DEFINITIONS } from '../config/blockDefinitions'
import { useServices } from '../state/BuilderContext'
import { useStore } from '../state/createStore'
import { Icon } from './ui/Icon'

/**
 * The only component that renders during a drag, and only when the drop target
 * changes. The drag engine positions the ghost, so it stays mounted.
 */
export function DragLayer() {
  const state = useStore(useServices().drag, (current) => current)
  const target = state?.target

  return (
    <div className="drag-layer" aria-hidden="true">
      {target && <div className="drop-indicator" data-shape={target.shape} style={target.box} />}
      <div className="drag-ghost" data-drag-ghost data-droppable={Boolean(target)}>
        {state && (
          <>
            <Icon name={state.source.type} />
            {BLOCK_DEFINITIONS[state.source.type].label}
          </>
        )}
      </div>
    </div>
  )
}
