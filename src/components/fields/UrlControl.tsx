import { useId } from 'react'
import type { UrlField } from '../../config/blockDefinitions'
import { useDraft } from '../../hooks/useDraft'
import type { PropValue } from '../../types/block'

interface UrlControlProps {
  field: UrlField
  value: string
  onChange: (value: PropValue) => void
}

/** Applied on blur or Enter, so a half-typed address is never requested. */
export function UrlControl({ field, value, onChange }: UrlControlProps) {
  const id = useId()
  const { text, error, setDraft, commit, commitOnKey } = useDraft(field, value, onChange)

  return (
    <div className="field">
      <label htmlFor={id}>{field.label}</label>
      <input
        id={id}
        type="text"
        inputMode="url"
        value={text}
        placeholder="https://"
        spellCheck={false}
        autoComplete="off"
        aria-invalid={error !== null}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={commitOnKey}
      />
      {error && (
        <p className="field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}
