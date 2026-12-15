import { createContext, useContext } from 'react'
import type { DragStore } from '../dnd/dragStore'
import type { BuilderStore } from './builderStore'
import type { NoticeStore } from './noticeStore'

export interface BuilderServices {
  builder: BuilderStore
  drag: DragStore
  notices: NoticeStore
}

/**
 * Carries the stores, not their state. The value never changes, so the context
 * itself never causes a render.
 */
export const BuilderContext = createContext<BuilderServices | null>(null)

export function useServices(): BuilderServices {
  const services = useContext(BuilderContext)
  if (!services) throw new Error('useServices must be used inside BuilderContext')
  return services
}
