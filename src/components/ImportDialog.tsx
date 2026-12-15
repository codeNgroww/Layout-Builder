import {
  type ChangeEvent,
  useDeferredValue,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { readLayoutFile } from '../services/layoutFile'
import { useServices } from '../state/BuilderContext'
import { countBlocks } from '../utils/layout'
import { type ParseResult, parseLayout } from '../utils/validate'

const MAX_VISIBLE_WARNINGS = 20

/** Validates as the text changes; nothing reaches the canvas until it passes. */
export function ImportDialog({ onClose }: { onClose: () => void }) {
  const { builder, notices } = useServices()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const latestFileRef = useRef<File>(undefined)
  const titleId = useId()
  const [text, setText] = useState('')
  const [fileError, setFileError] = useState<string | null>(null)
  const [isReading, setIsReading] = useState(false)

  const deferredText = useDeferredValue(text)
  const isChecking = isReading || deferredText !== text
  const result = useMemo(
    () => (deferredText.trim() === '' ? null : parseLayout(deferredText)),
    [deferredText],
  )

  // A layout effect cleans up before the dialog leaves the page, which is what
  // lets the browser return focus to the button that opened it.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    latestFileRef.current = file
    setFileError(null)
    setIsReading(true)
    const content = await readLayoutFile(file)
    // A second file may have been chosen while this one was being read.
    if (latestFileRef.current !== file) return
    setIsReading(false)
    if (content.ok) setText(content.text)
    else setFileError(content.error)
  }

  const handleImport = () => {
    if (!result?.ok) return
    builder.actions.replace(result.layout)
    notices.show('Layout imported. Undo brings back what you had.', 'success')
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <h2 id={titleId}>Import layout</h2>
      <p>Choose a file exported from this builder, or paste its JSON. It replaces the canvas.</p>

      <label className="button dialog__file">
        {isReading ? 'Reading file…' : 'Choose file'}
        <input type="file" accept=".json,application/json" onChange={handleFile} />
      </label>
      <textarea
        aria-label="Layout JSON"
        rows={9}
        value={text}
        spellCheck={false}
        placeholder={'{ "format": "dnd-builder", … }'}
        onChange={(event) => {
          setFileError(null)
          setText(event.target.value)
        }}
      />

      <div className="dialog__status" role="status">
        {isChecking ? (
          <p className="dialog__checking">
            <span className="spinner" /> Checking layout…
          </p>
        ) : (
          <ImportStatus result={fileError ? { ok: false, error: fileError } : result} />
        )}
      </div>

      <div className="dialog__actions">
        <button type="button" className="button" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="button button--primary"
          disabled={isChecking || fileError !== null || !result?.ok}
          onClick={handleImport}
        >
          Import
        </button>
      </div>
    </dialog>
  )
}

function ImportStatus({ result }: { result: ParseResult | null }) {
  if (!result) return null
  if (!result.ok) return <p className="dialog__error">{result.error}</p>

  const count = countBlocks(result.layout)
  const { warnings } = result
  const hidden = warnings.length - MAX_VISIBLE_WARNINGS
  return (
    <>
      <p className="dialog__ready">
        Ready to import {count} {count === 1 ? 'block' : 'blocks'}.
      </p>
      {warnings.length > 0 && (
        <ul className="dialog__warnings">
          {warnings.slice(0, MAX_VISIBLE_WARNINGS).map((warning, index) => (
            <li key={index}>{warning}</li>
          ))}
          {hidden > 0 && <li>And {hidden} more.</li>}
        </ul>
      )}
    </>
  )
}
