import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef } from 'react'
import type { DragSource } from '../dnd/dragStore'
import { getCanvasElement, getGhostElement } from '../dnd/elements'
import { startDrag } from '../dnd/startDrag'
import { useServices } from '../state/BuilderContext'
import { DEPTH_ERROR } from '../state/builderStore'

/** Connects the drag engine to the stores. The returned callback is stable. */
export function useBlockDrag() {
  const { builder, drag, notices } = useServices()
  const cancelRef = useRef<() => void>(undefined)

  useEffect(() => () => cancelRef.current?.(), [])

  return useCallback(
    (event: ReactPointerEvent, source: DragSource, sourceElement: HTMLElement | null = null) => {
      if (event.button !== 0 || !event.isPrimary) return
      cancelRef.current?.()
      cancelRef.current = startDrag({
        event: event.nativeEvent,
        source,
        sourceElement,
        store: drag,
        getCanvas: getCanvasElement,
        getGhost: getGhostElement,
        getLayout: () => builder.get().layout,
        onDrop: ({ parentId, index }) => {
          if (source.kind === 'move') {
            builder.actions.move(source.id, parentId, index)
            return
          }
          const error = builder.actions.addAt(source.type, parentId, index)
          if (error) notices.show(error, 'error')
        },
        onReject: (reason) => {
          if (reason === 'too-deep') notices.show(DEPTH_ERROR, 'error')
          if (reason === 'outside') {
            notices.show(
              source.kind === 'move'
                ? 'Dropped outside the canvas, so the block stayed where it was.'
                : 'Dropped outside the canvas, so nothing was added.',
            )
          }
        },
      })
    },
    [builder, drag, notices],
  )
}
