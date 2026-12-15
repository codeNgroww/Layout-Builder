import { type KeyboardEvent, useState } from 'react'
import type { FieldDefinition } from '../config/blockDefinitions'
import type { PropValue } from '../types/block'
import { parseField } from '../utils/sanitize'

/**
 * Holds what is being typed while it is not yet a valid value. The layout keeps
 * its last valid value until the draft passes validation.
 */
export function useDraft(
  field: FieldDefinition,
  value: string,
  onChange: (value: PropValue) => void,
) {
  const [draft, setDraft] = useState<string | null>(null)
  const result = draft === null ? null : parseField(field, draft)

  /** Applies a valid draft; an invalid one stays visible with its error. */
  const commit = () => {
    if (!result?.ok) return
    onChange(result.value)
    setDraft(null)
  }

  return {
    text: draft ?? value,
    error: result && !result.ok ? result.error : null,
    setDraft,
    commit,
    /** Also commits on the save shortcut, which the window handles after this. */
    commitOnKey: (event: KeyboardEvent) => {
      const isSave = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's'
      if (event.key === 'Enter' || isSave) commit()
    },
  }
}
