import { useId } from 'react'
import type { ColorField } from '../../config/blockDefinitions'
import { useDraft } from '../../hooks/useDraft'
import type { PropValue } from '../../types/block'

interface ColorControlProps {
  field: ColorField
  value: string
  onChange: (value: PropValue) => void
}

export function ColorControl({ field, value, onChange }: ColorControlProps) {
  const id = useId()
  const { text, error, setDraft, commit, commitOnKey } = useDraft(field, value, onChange)

  return (
    <div className="field">
      <label htmlFor={id}>{field.label}</label>
      <div className="color-input">
        <input
          type="color"
          value={value}
          aria-label={`${field.label} picker`}
          onChange={(event) => {
            setDraft(null)
            onChange(event.target.value)
          }}
        />
        <input
          id={id}
          type="text"
          value={text}
          maxLength={7}
          spellCheck={false}
          aria-invalid={error !== null}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={commitOnKey}
        />
      </div>
      {error && (
        <p className="field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}
