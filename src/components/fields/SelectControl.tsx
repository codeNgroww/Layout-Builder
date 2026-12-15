import { useId } from 'react'
import type { SelectField } from '../../config/blockDefinitions'

interface SelectControlProps {
  field: SelectField
  value: string
  onChange: (value: string) => void
}

export function SelectControl({ field, value, onChange }: SelectControlProps) {
  const name = useId()
  return (
    <fieldset className="field">
      <legend>{field.label}</legend>
      <div className="segmented">
        {field.options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
