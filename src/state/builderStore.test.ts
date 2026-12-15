import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_LAYOUT } from '../utils/layout'
import { createBuilderStore } from './builderStore'

describe('builderStore', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('undoes and redoes', () => {
    const { get, actions } = createBuilderStore()
    actions.add('text')
    const added = get().layout
    actions.undo()
    expect(get().layout).toBe(EMPTY_LAYOUT)
    expect(get().selectedId).toBeNull()
    actions.redo()
    expect(get().layout).toBe(added)
  })

  it('groups quick edits to one field into a single undo step', () => {
    const { get, actions } = createBuilderStore()
    actions.add('text')
    const id = get().selectedId ?? ''
    const steps = get().past.length
    actions.setProp(id, 'content', 'a')
    actions.setProp(id, 'content', 'ab')
    expect(get().past).toHaveLength(steps + 1)
    vi.advanceTimersByTime(2000)
    actions.setProp(id, 'content', 'abc')
    expect(get().past).toHaveLength(steps + 2)
  })

  it('is clean again after undoing back to the saved layout', () => {
    const { get, actions } = createBuilderStore()
    actions.add('text')
    actions.markSaved()
    actions.add('button')
    expect(get().layout).not.toBe(get().saved)
    actions.undo()
    expect(get().layout).toBe(get().saved)
  })

  it('adds into a selected container and after a selected block', () => {
    const { get, actions } = createBuilderStore()
    actions.add('container')
    const container = get().selectedId ?? ''
    actions.add('text')
    const text = get().selectedId
    actions.add('button')
    expect(get().layout.blocks[container]?.childIds).toEqual([text, get().selectedId])
  })

  it('moves in and out of containers with keyboard actions', () => {
    const { get, actions } = createBuilderStore()
    actions.add('container')
    const container = get().selectedId ?? ''
    actions.addAt('text', null, 1)
    const text = get().selectedId ?? ''
    actions.indent(text)
    expect(get().layout.blocks[container]?.childIds).toEqual([text])
    actions.outdent(text)
    expect(get().layout.rootIds).toEqual([container, text])
    actions.nudge(text, -1)
    expect(get().layout.rootIds).toEqual([text, container])
  })
})
