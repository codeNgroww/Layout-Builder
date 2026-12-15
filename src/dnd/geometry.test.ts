import { describe, expect, it } from 'vitest'
import { getAutoScroll, getPlacement } from './geometry'
import { getSnappedSpan } from './startResize'

const rect = { left: 100, top: 100, width: 200, height: 100 }

describe('getPlacement', () => {
  it('splits a full row by height and a partial row by width', () => {
    expect(getPlacement({ x: 290, y: 110 }, rect, 200).side).toBe('before')
    expect(getPlacement({ x: 290, y: 110 }, rect, 600).side).toBe('after')
  })
})

describe('getSnappedSpan', () => {
  it('snaps to whole columns and stays within the grid', () => {
    expect(getSnappedSpan(0, 596, 1184, 16)).toBe(6)
    expect(getSnappedSpan(0, -500, 1184, 16)).toBe(1)
    expect(getSnappedSpan(0, 9000, 1184, 16)).toBe(12)
  })
})

describe('getAutoScroll', () => {
  it('scrolls only near the edges', () => {
    const viewport = { left: 0, top: 0, width: 500, height: 500 }
    expect(getAutoScroll(250, viewport)).toBe(0)
    expect(getAutoScroll(5, viewport)).toBeLessThan(0)
    expect(getAutoScroll(495, viewport)).toBeGreaterThan(0)
  })
})
