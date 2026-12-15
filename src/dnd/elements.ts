import type { BlockId } from '../types/block'

export function getCanvasElement(): HTMLElement | null {
  return document.querySelector('[data-canvas]')
}

/** For when the focused control is about to disappear along with its block. */
export function focusCanvas(): void {
  getCanvasElement()?.focus({ preventScroll: true })
}

export function getGhostElement(): HTMLElement | null {
  return document.querySelector('[data-drag-ghost]')
}

/** Waits a frame so that a block added or moved by the same event is in the DOM. */
export function revealBlock(id: BlockId | null, { focus = false } = {}): void {
  if (id === null) return
  requestAnimationFrame(() => {
    const element = document.querySelector<HTMLElement>(`[data-block-id="${id}"]`)
    element?.scrollIntoView?.({ block: 'nearest' })
    if (focus) element?.focus({ preventScroll: true })
  })
}
