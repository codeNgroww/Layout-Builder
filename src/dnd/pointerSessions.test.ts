import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_LAYOUT } from '../utils/layout'
import { createDragStore } from './dragStore'
import { startDrag } from './startDrag'
import { startResize } from './startResize'

const pointer = (type: string, clientX: number, buttons: number) =>
  new PointerEvent(type, { pointerId: 1, isPrimary: true, clientX, buttons })

let element: HTMLElement
let cancel: () => void

beforeEach(() => {
  const list = document.createElement('div')
  element = document.createElement('div')
  list.append(element)
  document.body.append(list)
  Object.defineProperty(list, 'clientWidth', { value: 1200 })
  element.style.setProperty('--span', '12')
})

afterEach(() => {
  cancel()
  document.body.replaceChildren()
})

describe('startDrag', () => {
  it('ends when the pointer moves with no button held, because the release was missed', () => {
    const store = createDragStore()
    cancel = startDrag({
      event: pointer('pointerdown', 0, 1),
      source: { kind: 'new', type: 'text' },
      sourceElement: null,
      getCanvas: () => null,
      getGhost: () => null,
      getLayout: () => EMPTY_LAYOUT,
      store,
      onDrop: vi.fn(),
      onReject: vi.fn(),
    })
    window.dispatchEvent(pointer('pointermove', 50, 0))
    expect(store.get()).toBeNull()
    window.dispatchEvent(pointer('pointermove', 90, 1))
    expect(store.get()).toBeNull()
  })
})

describe('startResize', () => {
  it('applies the new width on release', () => {
    const onResize = vi.fn()
    cancel = startResize(pointer('pointerdown', 1200, 1), element, onResize)
    window.dispatchEvent(pointer('pointermove', 600, 1))
    window.dispatchEvent(pointer('pointerup', 600, 0))
    expect(onResize).toHaveBeenCalledExactlyOnceWith(6)
  })

  it.each([
    ['Escape', () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))],
    ['a missed release', () => window.dispatchEvent(pointer('pointermove', 500, 0))],
  ])('restores the width after %s', (_, interrupt) => {
    const onResize = vi.fn()
    cancel = startResize(pointer('pointerdown', 1200, 1), element, onResize)
    window.dispatchEvent(pointer('pointermove', 600, 1))
    expect(element.style.getPropertyValue('--span')).toBe('6')
    interrupt()
    window.dispatchEvent(pointer('pointerup', 600, 0))
    expect(element.style.getPropertyValue('--span')).toBe('12')
    expect(onResize).not.toHaveBeenCalled()
  })
})
