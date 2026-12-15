import { memo, useCallback } from 'react'
import type { FieldDefinition } from '../../config/blockDefinitions'
import { useBuilderActions } from '../../hooks/useBuilder'
import type { BlockId, PropValue } from '../../types/block'
import { ColorControl } from './ColorControl'
import { NumberControl } from './NumberControl'
import { SelectControl } from './SelectControl'
import { TextControl } from './TextControl'
import { UrlControl } from './UrlControl'

interface FieldControlProps {
  blockId: BlockId
  name: string
  field: FieldDefinition
  value: PropValue
}

/** Picks the control for a schema field. Memoized, so only the edited field renders. */
export const FieldControl = memo(function FieldControl({
  blockId,
  name,
  field,
  value,
}: FieldControlProps) {
  const { setProp } = useBuilderActions()
  const onChange = useCallback(
    (next: PropValue) => setProp(blockId, name, next),
    [blockId, name, setProp],
  )

  switch (field.kind) {
    case 'text':
      return <TextControl field={field} value={String(value)} onChange={onChange} />
    case 'number':
      return <NumberControl field={field} value={Number(value)} onChange={onChange} />
    case 'color':
      return <ColorControl field={field} value={String(value)} onChange={onChange} />
    case 'url':
      return <UrlControl field={field} value={String(value)} onChange={onChange} />
    case 'select':
      return <SelectControl field={field} value={String(value)} onChange={onChange} />
  }
})
