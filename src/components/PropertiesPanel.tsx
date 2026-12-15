import { memo } from 'react'
import { BLOCK_DEFINITIONS, type NumberField, getFields } from '../config/blockDefinitions'
import { GRID_COLUMNS } from '../config/limits'
import { focusCanvas } from '../dnd/elements'
import { useBuilderActions, useSelectedBlock } from '../hooks/useBuilder'
import type { PropValue } from '../types/block'
import { FieldControl } from './fields/FieldControl'
import { NumberControl } from './fields/NumberControl'

const WIDTH_FIELD: NumberField = {
  kind: 'number',
  label: 'Width',
  default: GRID_COLUMNS,
  min: 1,
  max: GRID_COLUMNS,
  step: 1,
  unit: ` / ${GRID_COLUMNS}`,
}

export const PropertiesPanel = memo(function PropertiesPanel() {
  const block = useSelectedBlock()
  const actions = useBuilderActions()

  if (!block) {
    return (
      <aside className="properties" data-empty="true" aria-label="Properties">
        <h2 className="panel-title">Properties</h2>
        <p className="properties__empty">Select a block on the canvas to edit it.</p>
      </aside>
    )
  }
  return (
    <aside className="properties" aria-label="Properties">
      <h2 className="panel-title">{BLOCK_DEFINITIONS[block.type].label} properties</h2>
      {/* Keyed by block so that an unfinished draft never carries over to another one. */}
      <div className="properties__fields" key={block.id}>
        {getFields(block.type).map(([name, field]) => (
          <FieldControl
            key={name}
            blockId={block.id}
            name={name}
            field={field}
            value={Reflect.get(block.props, name) as PropValue}
          />
        ))}
        <NumberControl
          field={WIDTH_FIELD}
          value={block.span}
          onChange={(span) => actions.setSpan(block.id, span)}
        />
      </div>
      <button
        type="button"
        className="button button--danger"
        onClick={() => {
          actions.remove(block.id)
          focusCanvas()
        }}
      >
        Delete block
      </button>
    </aside>
  )
})
