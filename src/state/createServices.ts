import { createDragStore } from '../dnd/dragStore'
import { loadLayout } from '../services/layoutStorage'
import type { BuilderServices } from './BuilderContext'
import { createBuilderStore } from './builderStore'
import { createNoticeStore } from './noticeStore'

/** Creates the app's stores, starting from the saved layout when there is one. */
export function createServices(): BuilderServices {
  const saved = loadLayout()
  const services: BuilderServices = {
    builder: createBuilderStore(saved?.ok ? saved.layout : undefined),
    drag: createDragStore(),
    notices: createNoticeStore(),
  }
  if (saved && !saved.ok) {
    services.notices.show(
      `The saved layout could not be loaded, so the canvas is empty. ${saved.error}`,
      'error',
    )
  } else if (saved?.ok && saved.warnings.length > 0) {
    services.notices.show('Parts of the saved layout were invalid and have been repaired.')
  }
  return services
}
