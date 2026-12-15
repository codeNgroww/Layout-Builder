import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
} from 'react'
import { focusCanvas, revealBlock } from '../dnd/elements'
import { startResize } from '../dnd/startResize'
import { useServices } from '../state/BuilderContext'
import { useBlockDrag } from './useBlockDrag'

function findBlockElement(target: EventTarget): HTMLElement | null {
  return target instanceof Element ? target.closest<HTMLElement>('[data-block-id]') : null
}

function isInside(target: EventTarget, selector: string): boolean {
  return target instanceof Element && target.closest(selector) !== null
}

/**
 * Handles every block interaction with one set of listeners on the canvas, so
 * blocks need no handler props and the cost does not grow with their number.
 */
export function useCanvasInteractions() {
  const { builder, notices } = useServices()
  const { actions } = builder
  const beginDrag = useBlockDrag()
  const cancelResizeRef = useRef<() => void>(undefined)

  useEffect(() => () => cancelResizeRef.current?.(), [])

  const onPointerDown = useCallback(
    (event: PointerEvent) => {
      const element = findBlockElement(event.target)
      const id = element?.dataset.blockId
      const block = id === undefined ? undefined : builder.get().layout.blocks[id]
      if (!element || !block || isInside(event.target, '[data-no-drag]')) return

      if (isInside(event.target, '[data-resize-handle]')) {
        if (event.button !== 0 || !event.isPrimary) return
        cancelResizeRef.current?.()
        cancelResizeRef.current = startResize(event.nativeEvent, element, (span) =>
          actions.setSpan(block.id, span),
        )
        return
      }
      // On touch, swiping a block scrolls the page; only the handle drags.
      if (event.pointerType === 'touch' && !isInside(event.target, '[data-drag-handle]')) return
      beginDrag(event, { kind: 'move', type: block.type, id: block.id }, element)
    },
    [actions, beginDrag, builder],
  )

  const onClick = useCallback(
    (event: MouseEvent) => {
      if (isInside(event.target, '[data-no-drag], [data-resize-handle]')) return
      actions.select(findBlockElement(event.target)?.dataset.blockId ?? null)
    },
    [actions],
  )

  const onKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const id = event.target instanceof HTMLElement ? event.target.dataset.blockId : undefined
      if (id === undefined) return

      const run = (action: () => void) => {
        event.preventDefault()
        action()
        revealBlock(id, { focus: true })
      }

      if (event.altKey) {
        if (event.key === 'ArrowUp') run(() => actions.nudge(id, -1))
        if (event.key === 'ArrowDown') run(() => actions.nudge(id, 1))
        if (event.key === 'ArrowLeft') run(() => actions.outdent(id))
        if (event.key === 'ArrowRight') {
          run(() => {
            const error = actions.indent(id)
            if (error) notices.show(error, 'error')
          })
        }
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'd') {
        event.preventDefault()
        const error = actions.duplicate(id)
        if (error) notices.show(error, 'error')
        else revealBlock(builder.get().selectedId, { focus: true })
        return
      }
      if (event.key === 'Enter' || event.key === ' ') run(() => actions.select(id))
      if (event.key === 'Escape') run(() => actions.select(null))
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault()
        actions.remove(id)
        focusCanvas()
      }
    },
    [actions, builder, notices],
  )

  return { onPointerDown, onClick, onKeyDown }
}
