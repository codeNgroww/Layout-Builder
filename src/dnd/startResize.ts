import { GRID_COLUMNS } from '../config/limits'
import { clamp } from '../utils/helpers'

/** Width in columns for a block whose right edge is at `right`, snapped to the grid. */
export function getSnappedSpan(
  left: number,
  right: number,
  listWidth: number,
  gap: number,
): number {
  const column = (listWidth + gap) / GRID_COLUMNS
  return clamp(Math.round((right - left + gap) / column), 1, GRID_COLUMNS)
}

/**
 * Previews the width on the element itself and reports it once, on release, so a
 * resize is one state update and one undo step.
 */
export function startResize(
  event: PointerEvent,
  element: HTMLElement,
  onResize: (span: number) => void,
): () => void {
  const list = element.parentElement
  if (!list) return () => {}
  const { pointerId } = event
  const { left } = element.getBoundingClientRect()
  const listWidth = list.clientWidth
  const gap = Number.parseFloat(getComputedStyle(list).columnGap) || 0
  const initial = element.style.getPropertyValue('--span')
  let span: number | null = null

  function handleMove(moveEvent: PointerEvent): void {
    if (moveEvent.pointerId !== pointerId) return
    // The release was missed, for example because a context menu opened.
    if (moveEvent.buttons === 0) {
      stop()
      return
    }
    const next = getSnappedSpan(left, moveEvent.clientX, listWidth, gap)
    if (next === span) return
    span = next
    element.style.setProperty('--span', String(next))
  }

  function finish(endEvent: PointerEvent): void {
    if (endEvent.pointerId !== pointerId) return
    const result = span
    stop()
    if (endEvent.type === 'pointerup' && result !== null) onResize(result)
  }

  function handleKeyDown(keyEvent: KeyboardEvent): void {
    // Layout shortcuts must not change the tree in the middle of a resize.
    keyEvent.preventDefault()
    keyEvent.stopPropagation()
    if (keyEvent.key === 'Escape') stop()
  }

  function stop(): void {
    window.removeEventListener('pointermove', handleMove)
    window.removeEventListener('pointerup', finish)
    window.removeEventListener('pointercancel', finish)
    window.removeEventListener('keydown', handleKeyDown, { capture: true })
    window.removeEventListener('blur', stop)
    element.style.setProperty('--span', initial)
    delete document.body.dataset.resizing
  }

  document.body.dataset.resizing = 'true'
  window.addEventListener('pointermove', handleMove)
  window.addEventListener('pointerup', finish)
  window.addEventListener('pointercancel', finish)
  window.addEventListener('keydown', handleKeyDown, { capture: true })
  window.addEventListener('blur', stop)
  return stop
}
