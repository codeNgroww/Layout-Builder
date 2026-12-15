import { useCallback, useState } from 'react'
import { Canvas } from './components/Canvas'
import { DragLayer } from './components/DragLayer'
import { ImportDialog } from './components/ImportDialog'
import { NoticeBar } from './components/NoticeBar'
import { Palette } from './components/Palette'
import { PropertiesPanel } from './components/PropertiesPanel'
import { Toolbar } from './components/Toolbar'
import { useGlobalShortcuts } from './hooks/useGlobalShortcuts'
import { useLayoutPersistence } from './hooks/useLayoutPersistence'
import type { Viewport } from './types/viewport'

export default function App() {
  const [viewport, setViewport] = useState<Viewport>('desktop')
  const [isPreview, setIsPreview] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const { save, reload, exportFile, clear } = useLayoutPersistence()
  useGlobalShortcuts(save)

  const openImport = useCallback(() => setIsImporting(true), [])
  const closeImport = useCallback(() => setIsImporting(false), [])

  return (
    <div className="app" data-preview={isPreview}>
      <Toolbar
        viewport={viewport}
        onViewportChange={setViewport}
        isPreview={isPreview}
        onPreviewChange={setIsPreview}
        onSave={save}
        onReload={reload}
        onImport={openImport}
        onExport={exportFile}
        onClear={clear}
      />
      {!isPreview && <Palette />}
      <Canvas viewport={viewport} isPreview={isPreview} />
      {!isPreview && <PropertiesPanel />}
      <DragLayer />
      <NoticeBar />
      {isImporting && <ImportDialog onClose={closeImport} />}
    </div>
  )
}
