import type { Layout, ParentId } from '../types/block'
import { canInsert, canMove, getChildIds, isWithin } from '../utils/layout'
import type { DragSource, DropTarget } from './dragStore'
import {
  type Placement,
  type Point,
  getDistance,
  getIndicatorLine,
  getPlacement,
  isNearEdge,
} from './geometry'

export const ROOT_LIST = 'root'

export type DropResult =
  { status: 'ok'; target: DropTarget } | { status: 'outside' | 'self' | 'too-deep' }

const CONTAINER_EDGE = 10

function findList(canvas: HTMLElement, parentId: ParentId): HTMLElement | null {
  return canvas.querySelector(`[data-list-id="${parentId ?? ROOT_LIST}"]`)
}

function getBlockElement(element: Element): HTMLElement | null {
  return element.closest<HTMLElement>('[data-block-id]')
}

/**
 * Maps a pointer position to an insertion point. Asking the browser what is
 * under the pointer costs the same however many blocks there are, and works
 * through nesting, wrapping and scrolling without cached rectangles.
 */
export function findDropTarget(
  point: Point,
  canvas: HTMLElement,
  layout: Layout,
  source: DragSource,
): DropResult {
  const hit = document.elementFromPoint(point.x, point.y)
  if (!hit || !canvas.contains(hit)) return { status: 'outside' }

  const blockElement = getBlockElement(hit)
  const blockId = blockElement?.dataset.blockId ?? null
  const block = blockId === null ? undefined : layout.blocks[blockId]

  if (source.kind === 'move' && isWithin(layout, blockId, source.id)) return { status: 'self' }

  const isAllowed = (parentId: ParentId) =>
    source.kind === 'move'
      ? canMove(layout, source.id, parentId)
      : canInsert(layout, source.type, parentId)

  if (blockElement && block) {
    const enters =
      block.type === 'container' &&
      !isNearEdge(point, blockElement.getBoundingClientRect(), CONTAINER_EDGE) &&
      isAllowed(block.id)
    if (!enters) {
      if (!isAllowed(block.parentId)) return { status: 'too-deep' }
      return { status: 'ok', target: besideBlock(point, blockElement, layout, block.parentId) }
    }
  }

  const parentId = block?.id ?? null
  if (!isAllowed(parentId)) return { status: 'too-deep' }
  const list = findList(canvas, parentId)
  if (!list) return { status: 'outside' }
  return { status: 'ok', target: insideList(point, list, layout, parentId) }
}

function besideBlock(
  point: Point,
  element: HTMLElement,
  layout: Layout,
  parentId: ParentId,
): DropTarget {
  const rect = element.getBoundingClientRect()
  const list = element.parentElement
  const placement = getPlacement(point, rect, list?.clientWidth ?? rect.width)
  return atPlacement(element, list, layout, parentId, placement)
}

function atPlacement(
  element: HTMLElement,
  list: HTMLElement | null,
  layout: Layout,
  parentId: ParentId,
  placement: Placement,
): DropTarget {
  const position = getChildIds(layout, parentId).indexOf(element.dataset.blockId ?? '')
  const gap = list ? Number.parseFloat(getComputedStyle(list).rowGap) || 0 : 0
  return {
    parentId,
    index: placement.side === 'before' ? position : position + 1,
    shape: 'line',
    box: getIndicatorLine(element.getBoundingClientRect(), placement, gap),
  }
}

/** The pointer is in a gap, in padding, or below the last block. */
function insideList(
  point: Point,
  list: HTMLElement,
  layout: Layout,
  parentId: ParentId,
): DropTarget {
  const children = [...list.children].filter(
    (child): child is HTMLElement => child instanceof HTMLElement && 'blockId' in child.dataset,
  )
  const last = children.at(-1)
  if (!last) {
    const { left, top, width, height } = list.getBoundingClientRect()
    return { parentId, index: 0, shape: 'area', box: { left, top, width, height } }
  }
  if (point.y > last.getBoundingClientRect().bottom) {
    return atPlacement(last, list, layout, parentId, { side: 'after', axis: 'vertical' })
  }
  let nearest = last
  let nearestDistance = Infinity
  for (const child of children) {
    const distance = getDistance(point, child.getBoundingClientRect())
    if (distance < nearestDistance) {
      nearest = child
      nearestDistance = distance
    }
  }
  return besideBlock(point, nearest, layout, parentId)
}
