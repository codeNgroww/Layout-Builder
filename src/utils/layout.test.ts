import { describe, expect, it } from 'vitest'
import type { BlockType, Layout, ParentId } from '../types/block'
import {
  EMPTY_LAYOUT,
  createBlock,
  duplicateBlock,
  insertBlock,
  moveBlock,
  removeBlock,
  updateProp,
  updateSpan,
} from './layout'

function add(layout: Layout, type: BlockType, parentId: ParentId = null): [Layout, string] {
  const block = createBlock(type, parentId)
  return [insertBlock(layout, block, Number.MAX_SAFE_INTEGER), block.id]
}

function setup() {
  const [one, container] = add(EMPTY_LAYOUT, 'container')
  const [two, child] = add(one, 'text', container)
  const [three, a] = add(two, 'text')
  const [layout, b] = add(three, 'button')
  return { layout, container, child, a, b }
}

describe('moveBlock', () => {
  it('reorders within a list, with the index counted before removal', () => {
    const { layout, container, a, b } = setup()
    expect(moveBlock(layout, container, null, 2).rootIds).toEqual([a, container, b])
    expect(moveBlock(layout, b, null, 0).rootIds).toEqual([b, container, a])
  })

  it('returns the same layout when dropped where it already is', () => {
    const { layout, a } = setup()
    expect(moveBlock(layout, a, null, 1)).toBe(layout)
    expect(moveBlock(layout, a, null, 2)).toBe(layout)
  })

  it('moves between lists and updates both', () => {
    const { layout, container, child, a, b } = setup()
    const next = moveBlock(layout, a, container, 0)
    expect(next.rootIds).toEqual([container, b])
    expect(next.blocks[container]?.childIds).toEqual([a, child])
    expect(next.blocks[a]?.parentId).toBe(container)
  })

  it('refuses to put a block inside itself, a descendant, or a leaf', () => {
    const { layout, container, a, b } = setup()
    const [nested, inner] = add(layout, 'container', container)
    expect(moveBlock(nested, container, container, 0)).toBe(nested)
    expect(moveBlock(nested, container, inner, 0)).toBe(nested)
    expect(moveBlock(nested, a, b, 0)).toBe(nested)
  })

  it('refuses to nest containers too deeply', () => {
    const [one, first] = add(EMPTY_LAYOUT, 'container')
    const [two, second] = add(one, 'container', first)
    const [three, third] = add(two, 'container', second)
    const [layout, other] = add(three, 'container')
    expect(moveBlock(layout, other, third, 0)).toBe(layout)
    expect(moveBlock(layout, other, second, 0)).not.toBe(layout)
  })
})

describe('other operations', () => {
  it('removes a container together with its contents', () => {
    const { layout, container, a, b } = setup()
    const next = removeBlock(layout, container)
    expect(Object.keys(next.blocks).sort()).toEqual([a, b].sort())
    expect(next.rootIds).toEqual([a, b])
  })

  it('duplicates a subtree with new ids', () => {
    const { layout, container, child } = setup()
    const { layout: next, newId } = duplicateBlock(layout, container)
    expect(next.rootIds.slice(0, 2)).toEqual([container, newId])
    const copy = next.blocks[newId ?? '']
    expect(copy?.childIds).toHaveLength(1)
    expect(copy?.childIds[0]).not.toBe(child)
    expect(next.blocks[copy?.childIds[0] ?? '']?.parentId).toBe(newId)
  })

  it('replaces only the edited block', () => {
    const { layout, a, b, container } = setup()
    const next = updateProp(layout, a, 'content', 'Hello')
    expect(next.blocks[a]).not.toBe(layout.blocks[a])
    expect(next.blocks[b]).toBe(layout.blocks[b])
    expect(next.blocks[container]).toBe(layout.blocks[container])
  })

  it('ignores unsafe values and unknown properties', () => {
    const { layout, a, b } = setup()
    expect(updateProp(layout, b, 'href', 'javascript:alert(1)')).toBe(layout)
    expect(updateProp(layout, a, 'color', 'url(x)')).toBe(layout)
    expect(updateProp(layout, a, '__proto__', 'x')).toBe(layout)
    expect(updateSpan(layout, a, Number.NaN)).toBe(layout)
    expect(updateSpan(layout, a, 99)).toBe(layout)
  })
})
