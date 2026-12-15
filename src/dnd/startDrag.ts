import type { Layout } from '../types/block'
import type { DragSource, DragStore, DropTarget } from './dragStore'
import { type DropResult, findDropTarget } from './findDropTarget'
import { type Point, getAutoScroll } from './geometry'

const DRAG_THRESHOLD = 5
const GHOST_OFFSET = 14

export interface DragOptions {
  event: PointerEvent
  source: DragSource
  /** The element being moved, dimmed while it is dragged. */
  sourceElement: HTMLElement | null
  getCanvas: () => HTMLElement | null
  getGhost: () => HTMLElement | null
  getLayout: () => Layout
  store: DragStore
  onDrop: (target: DropTarget) => void
  onReject: (reason: Exclude<DropResult['status'], 'ok'>) => void
}

function isSameTarget(a: DropTarget | null, b: DropTarget | null): boolean {
  if (a === null || b === null) return a === b
  return (
    a.parentId === b.parentId &&
    a.index === b.index &&
    a.box.left === b.box.left &&
    a.box.top === b.box.top &&
    a.box.width === b.box.width &&
    a.box.height === b.box.height
  )
}

/** After a drag the browser still fires a click, which would change the selection. */
function suppressNextClick(): void {
  const stop = (event: MouseEvent) => event.stopPropagation()
  window.addEventListener('click', stop, { capture: true, once: true })
  setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0)
}

/**
 * Runs one drag from pointer down to release. Pointer moves are only recorded;
 * the work happens at most once per animation frame. The ghost is moved by
 * writing its transform directly, and the store changes only when the drop
 * target does. Returns a function that cancels the drag.
 */
export function startDrag(options: DragOptions): () => void {
  const { event, source, sourceElement, store } = options
  const { pointerId } = event
  const start: Point = { x: event.clientX, y: event.clientY }
  const point: Point = { ...start }
  let active = false
  let frame = 0
  let result: DropResult = { status: 'outside' }

  function update(): void {
    const ghost = options.getGhost()
    if (ghost) {
      ghost.style.transform = `translate3d(${point.x + GHOST_OFFSET}px, ${point.y + GHOST_OFFSET}px, 0)`
    }
    const canvas = options.getCanvas()
    if (!canvas) return
    result = findDropTarget(point, canvas, options.getLayout(), source)
    if (result.status !== 'outside') {
      const speed = getAutoScroll(point.y, canvas.getBoundingClientRect())
      if (speed !== 0) canvas.scrollTop += speed
    }
    const target = result.status === 'ok' ? result.target : null
    if (!isSameTarget(store.get()?.target ?? null, target)) store.set({ source, target })
  }

  function tick(): void {
    update()
    frame = requestAnimationFrame(tick)
  }

  function activate(): void {
    active = true
    store.set({ source, target: null })
    document.body.dataset.dragging = 'true'
    if (sourceElement) sourceElement.dataset.dragSource = 'true'
    tick()
  }

  function handleMove(moveEvent: PointerEvent): void {
    if (moveEvent.pointerId !== pointerId) return
    // The release was missed, for example because a context menu opened.
    if (moveEvent.buttons === 0) {
      stop()
      return
    }
    point.x = moveEvent.clientX
    point.y = moveEvent.clientY
    if (!active && Math.hypot(point.x - start.x, point.y - start.y) >= DRAG_THRESHOLD) activate()
  }

  function handleUp(upEvent: PointerEvent): void {
    if (upEvent.pointerId !== pointerId) return
    if (!active) {
      stop()
      return
    }
    // A fast flick can end before the next frame, so resolve the final position now.
    point.x = upEvent.clientX
    point.y = upEvent.clientY
    update()
    const final = result
    stop()
    suppressNextClick()
    if (final.status === 'ok') options.onDrop(final.target)
    else options.onReject(final.status)
  }

  function handleCancel(cancelEvent: PointerEvent): void {
    if (cancelEvent.pointerId === pointerId) stop()
  }

  function handleKeyDown(keyEvent: KeyboardEvent): void {
    if (!active) return
    // Layout shortcuts must not change the tree in the middle of a drag.
    keyEvent.preventDefault()
    keyEvent.stopPropagation()
    if (keyEvent.key === 'Escape') stop()
  }

  function stop(): void {
    cancelAnimationFrame(frame)
    window.removeEventListener('pointermove', handleMove)
    window.removeEventListener('pointerup', handleUp)
    window.removeEventListener('pointercancel', handleCancel)
    window.removeEventListener('keydown', handleKeyDown, { capture: true })
    window.removeEventListener('blur', stop)
    delete document.body.dataset.dragging
    if (sourceElement) delete sourceElement.dataset.dragSource
    store.set(null)
  }

  window.addEventListener('pointermove', handleMove)
  window.addEventListener('pointerup', handleUp)
  window.addEventListener('pointercancel', handleCancel)
  window.addEventListener('keydown', handleKeyDown, { capture: true })
  window.addEventListener('blur', stop)
  return stop
}
