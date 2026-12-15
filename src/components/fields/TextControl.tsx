import { useId } from 'react'
import type { TextField } from '../../config/blockDefinitions'

interface TextControlProps {
  field: TextField
  value: string
  onChange: (value: string) => void
}

export function TextControl({ field, value, onChange }: TextControlProps) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{field.label}</label>
      {field.multiline ? (
        <textarea
          id={id}
          rows={4}
          value={value}
          maxLength={field.maxLength}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          id={id}
          type="text"
          value={value}
          maxLength={field.maxLength}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </div>
  )
}
