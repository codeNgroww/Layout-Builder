import { describe, expect, it } from 'vitest'
import { MAX_BLOCKS } from '../config/limits'
import { createStressLayout } from '../dev/stressLayout'
import { serializeLayout } from './serialize'
import { parseLayout, validateLayout } from './validate'

const wrap = (blocks: unknown) => ({ format: 'dnd-builder', version: 1, blocks })

function accept(input: unknown) {
  const result = validateLayout(input)
  if (!result.ok) throw new Error(result.error)
  return result
}

describe('parseLayout', () => {
  it('reproduces an exported layout exactly', () => {
    const layout = createStressLayout(60)
    const result = parseLayout(serializeLayout(layout))
    expect(result).toEqual({ ok: true, layout, warnings: [] })
  })

  it.each(['', '{', 'null', '[]', '"text"', '{}'])('rejects %j', (json) => {
    expect(parseLayout(json).ok).toBe(false)
  })

  it('does not overflow on deeply nested JSON', () => {
    expect(parseLayout('['.repeat(100_000) + ']'.repeat(100_000)).ok).toBe(false)
  })
})

describe('validateLayout', () => {
  it.each([
    { format: 'other', version: 1, blocks: [] },
    { format: 'dnd-builder', version: 2, blocks: [] },
    wrap('x'),
    wrap([{ type: 'script' }, null, 5]),
    wrap(Array.from({ length: MAX_BLOCKS + 1 }, () => ({ type: 'text' }))),
  ])('rejects unusable document %#', (input) => {
    expect(validateLayout(input).ok).toBe(false)
  })

  it('skips types that only exist on Object.prototype', () => {
    const { layout, warnings } = accept(
      wrap([{ type: 'constructor' }, { type: 'toString' }, { type: 'text' }]),
    )
    expect(layout.rootIds).toHaveLength(1)
    expect(warnings.filter((warning) => warning.includes('skipped'))).toHaveLength(2)
  })

  it('replaces unsafe property values and drops unknown ones', () => {
    const { layout } = accept(
      wrap([
        {
          id: 'b-1',
          type: 'button',
          span: 4,
          evil: true,
          props: { href: 'javascript:alert(1)', background: 'url(x)', onClick: 'alert(1)' },
        },
      ]),
    )
    const block = layout.blocks['b-1']
    expect(block?.props).toMatchObject({ href: '', background: '#0f766e' })
    expect(block).not.toHaveProperty('evil')
    expect(block?.props).not.toHaveProperty('onClick')
  })

  it('does not pollute prototypes', () => {
    const result = parseLayout(
      '{"format":"dnd-builder","version":1,"__proto__":{"polluted":1},"blocks":[{"id":"__proto__","type":"text","props":{"__proto__":{"polluted":1}}}]}',
    )
    expect(result.ok).toBe(true)
    expect({}).not.toHaveProperty('polluted')
  })

  it('gives duplicate ids a new one, including a child reusing its parent id', () => {
    const { layout } = accept(
      wrap([
        { id: 'b-1', type: 'container', children: [{ id: 'b-1', type: 'text' }] },
        { id: 'b-1', type: 'text' },
      ]),
    )
    expect(Object.keys(layout.blocks)).toHaveLength(3)
    expect(layout.blocks['b-1']?.type).toBe('container')
  })

  it('clamps numbers and skips containers nested too deeply', () => {
    const nest = (depth: number): unknown => ({
      type: 'container',
      span: 500,
      children: depth > 0 ? [nest(depth - 1)] : [],
    })
    const { layout } = accept(wrap([nest(10)]))
    expect(Object.keys(layout.blocks)).toHaveLength(3)
    expect(Object.values(layout.blocks).every((block) => block.span === 12)).toBe(true)
  })
})
