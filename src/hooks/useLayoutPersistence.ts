import { useCallback, useEffect } from 'react'
import { downloadLayout } from '../services/layoutFile'
import { loadLayout, saveLayout } from '../services/layoutStorage'
import { useServices } from '../state/BuilderContext'
import { EMPTY_LAYOUT } from '../utils/layout'

/** Save, reload, export and clear, with feedback for each outcome. */
export function useLayoutPersistence() {
  const { builder, notices } = useServices()

  const save = useCallback(() => {
    const error = saveLayout(builder.get().layout)
    if (error) {
      notices.show(error, 'error')
      return
    }
    builder.actions.markSaved()
    notices.show('Layout saved in this browser.', 'success')
  }, [builder, notices])

  const reload = useCallback(() => {
    const result = loadLayout()
    if (!result) {
      notices.show('Nothing has been saved in this browser yet.')
    } else if (!result.ok) {
      notices.show(`The saved layout could not be loaded. ${result.error}`, 'error')
    } else {
      builder.actions.replace(result.layout)
      builder.actions.markSaved()
      notices.show('Saved layout loaded. Undo brings back what you had.', 'success')
    }
  }, [builder, notices])

  const exportFile = useCallback(() => {
    downloadLayout(builder.get().layout)
    notices.show('Layout exported as layout.json.', 'success')
  }, [builder, notices])

  const clear = useCallback(() => {
    builder.actions.replace(EMPTY_LAYOUT)
    notices.show('Canvas cleared. Undo brings it back.')
  }, [builder, notices])

  useEffect(() => {
    const warnAboutUnsavedChanges = (event: BeforeUnloadEvent) => {
      const { layout, saved } = builder.get()
      if (layout !== saved) event.preventDefault()
    }
    window.addEventListener('beforeunload', warnAboutUnsavedChanges)
    return () => window.removeEventListener('beforeunload', warnAboutUnsavedChanges)
  }, [builder])

  return { save, reload, exportFile, clear }
}
