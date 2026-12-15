import type { Box } from './dragStore'

export interface Point {
  x: number
  y: number
}

export interface Placement {
  side: 'before' | 'after'
  axis: 'horizontal' | 'vertical'
}

const FULL_ROW_RATIO = 0.75
const LINE_THICKNESS = 3

/** Blocks that fill their row split top/bottom; side-by-side blocks split left/right. */
export function getPlacement(point: Point, rect: Box, listWidth: number): Placement {
  if (point.y < rect.top) return { side: 'before', axis: 'vertical' }
  if (point.y > rect.top + rect.height) return { side: 'after', axis: 'vertical' }
  const isFullRow = rect.width > listWidth * FULL_ROW_RATIO
  const isBefore = isFullRow
    ? point.y < rect.top + rect.height / 2
    : point.x < rect.left + rect.width / 2
  return { side: isBefore ? 'before' : 'after', axis: isFullRow ? 'vertical' : 'horizontal' }
}

export function getIndicatorLine(rect: Box, { side, axis }: Placement, gap: number): Box {
  const offset = gap / 2 + LINE_THICKNESS / 2
  if (axis === 'vertical') {
    const top =
      side === 'before' ? rect.top - offset : rect.top + rect.height + offset - LINE_THICKNESS
    return { left: rect.left, top, width: rect.width, height: LINE_THICKNESS }
  }
  const left =
    side === 'before' ? rect.left - offset : rect.left + rect.width + offset - LINE_THICKNESS
  return { left, top: rect.top, width: LINE_THICKNESS, height: rect.height }
}

export function getDistance(point: Point, rect: Box): number {
  const dx = Math.max(rect.left - point.x, 0, point.x - rect.left - rect.width)
  const dy = Math.max(rect.top - point.y, 0, point.y - rect.top - rect.height)
  return Math.hypot(dx, dy)
}

export function isNearEdge(point: Point, rect: Box, margin: number): boolean {
  return (
    point.x - rect.left < margin ||
    rect.left + rect.width - point.x < margin ||
    point.y - rect.top < margin ||
    rect.top + rect.height - point.y < margin
  )
}

/** Scroll speed in pixels per frame, rising towards the edge of the viewport. */
export function getAutoScroll(y: number, viewport: Box, zone = 56, maxSpeed = 16): number {
  const fromTop = y - viewport.top
  const fromBottom = viewport.top + viewport.height - y
  if (fromTop < zone) return -maxSpeed * Math.min(1, (zone - fromTop) / zone)
  if (fromBottom < zone) return maxSpeed * Math.min(1, (zone - fromBottom) / zone)
  return 0
}
