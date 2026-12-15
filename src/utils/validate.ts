import { BLOCK_DEFINITIONS, getFields, isBlockType } from '../config/blockDefinitions'
import { GRID_COLUMNS, MAX_BLOCKS, MAX_CONTAINER_DEPTH, MAX_IMPORT_LENGTH } from '../config/limits'
import type { Block, BlockId, BlockType, Layout, ParentId, PropValue } from '../types/block'
import { clamp, createId, isValidId } from './helpers'
import { parseField } from './sanitize'
import { LAYOUT_FORMAT, LAYOUT_VERSION } from './serialize'

export type ParseResult =
  { ok: true; layout: Layout; warnings: string[] } | { ok: false; error: string }

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Reads own keys only, so nothing is picked up from a prototype. */
function read(record: UnknownRecord, key: string): unknown {
  return Object.hasOwn(record, key) ? record[key] : undefined
}

function parseProps(
  type: BlockType,
  raw: unknown,
  warn: (message: string) => void,
): Record<string, PropValue> {
  const source = isRecord(raw) ? raw : {}
  return Object.fromEntries(
    getFields(type).map(([key, field]) => {
      const value = read(source, key)
      const result = parseField(field, value)
      if (!result.ok) {
        warn(`"${key}" was ${value === undefined ? 'missing' : 'invalid'}, so the default is used.`)
        return [key, field.default]
      }
      const adjusted = field.kind === 'number' || field.kind === 'text'
      if (adjusted && result.value !== value) warn(`"${key}" was adjusted to an allowed value.`)
      return [key, result.value]
    }),
  )
}

/**
 * Builds a layout from scratch out of recognised values; the input object is
 * never reused. A broken document is rejected. A broken block is skipped or
 * repaired, with a warning the user sees before applying.
 */
export function validateLayout(input: unknown): ParseResult {
  if (!isRecord(input)) return { ok: false, error: 'The layout must be a JSON object.' }
  if (read(input, 'format') !== LAYOUT_FORMAT) {
    return { ok: false, error: 'This is not a layout exported from this builder.' }
  }
  if (read(input, 'version') !== LAYOUT_VERSION) {
    return { ok: false, error: `Only layout version ${LAYOUT_VERSION} is supported.` }
  }
  const rawBlocks = read(input, 'blocks')
  if (!Array.isArray(rawBlocks)) return { ok: false, error: 'The "blocks" list is missing.' }

  const blocks: Record<BlockId, Block> = {}
  const warnings: string[] = []
  let seen = 0

  const parseList = (list: unknown[], parentId: ParentId, depth: number, path: string) => {
    const ids: BlockId[] = []
    list.forEach((raw, index) => {
      seen += 1
      if (seen > MAX_BLOCKS) return
      const where = `${path}${index + 1}`
      const warn = (message: string) => warnings.push(`Block ${where}: ${message}`)

      const type = isRecord(raw) ? read(raw, 'type') : undefined
      if (!isRecord(raw) || !isBlockType(type)) {
        warn('skipped because its type is not recognised.')
        return
      }
      if (type === 'container' && depth >= MAX_CONTAINER_DEPTH) {
        warn(`skipped because containers can only nest ${MAX_CONTAINER_DEPTH} deep.`)
        return
      }

      let id = read(raw, 'id')
      if (!isValidId(id) || Object.hasOwn(blocks, id)) {
        warn('given a new id because its own was missing, invalid or already used.')
        id = createId()
      }
      const blockId = id as BlockId

      const rawSpan = read(raw, 'span')
      let span = BLOCK_DEFINITIONS[type].defaultSpan
      if (typeof rawSpan === 'number' && Number.isFinite(rawSpan)) {
        span = clamp(Math.round(rawSpan), 1, GRID_COLUMNS)
      }
      if (span !== rawSpan) warn('its width was invalid and has been adjusted.')

      const props = parseProps(type, read(raw, 'props'), warn)
      const base = { id: blockId, type, parentId, span, props, childIds: [] as BlockId[] }
      // Registered before its children so that they cannot claim the same id.
      blocks[blockId] = base as unknown as Block
      ids.push(blockId)

      const children = read(raw, 'children')
      if (type !== 'container') {
        if (children !== undefined) warn('its children were ignored; only containers have them.')
      } else if (Array.isArray(children)) {
        base.childIds = parseList(children, blockId, depth + 1, `${where}.`)
      } else if (children !== undefined) {
        warn('its children were ignored because they are not a list.')
      }
    })
    return ids
  }

  const rootIds = parseList(rawBlocks, null, 0, '')
  if (seen > MAX_BLOCKS) {
    return { ok: false, error: `Layouts are limited to ${MAX_BLOCKS} blocks.` }
  }
  if (rawBlocks.length > 0 && rootIds.length === 0) {
    return { ok: false, error: 'None of the blocks in this layout are recognised.' }
  }
  return { ok: true, layout: { rootIds, blocks }, warnings }
}

export function parseLayout(json: string): ParseResult {
  if (json.trim() === '') return { ok: false, error: 'There is no JSON to import.' }
  if (json.length > MAX_IMPORT_LENGTH) return { ok: false, error: 'This layout is too large.' }
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    return { ok: false, error: 'This is not valid JSON. Check for missing quotes or brackets.' }
  }
  return validateLayout(data)
}
