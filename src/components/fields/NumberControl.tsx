import { useId } from 'react'
import type { NumberField } from '../../config/blockDefinitions'

interface NumberControlProps {
  field: NumberField
  value: number
  onChange: (value: number) => void
}

/** A slider, so every position is a valid value and the canvas can follow live. */
export function NumberControl({ field, value, onChange }: NumberControlProps) {
  const id = useId()
  return (
    <div className="field">
      <div className="field__row">
        <label htmlFor={id}>{field.label}</label>
        <output htmlFor={id}>
          {value}
          {field.unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={field.min}
        max={field.max}
        step={field.step}
        value={value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </div>
  )
}
