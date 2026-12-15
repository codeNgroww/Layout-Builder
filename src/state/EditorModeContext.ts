import { createContext, useContext } from 'react'

/** True when the canvas shows the finished page rather than the editor. */
export const PreviewContext = createContext(false)

export function useIsPreview(): boolean {
  return useContext(PreviewContext)
}
