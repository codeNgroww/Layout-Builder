import type { BlockPropsMap, BlockType } from '../types/block'
import { MAX_TEXT_LENGTH } from './limits'

interface FieldBase {
  label: string
}

export interface TextField extends FieldBase {
  kind: 'text'
  default: string
  maxLength: number
  multiline?: boolean
}

export interface NumberField extends FieldBase {
  kind: 'number'
  default: number
  min: number
  max: number
  step: number
  unit: string
}

export interface ColorField extends FieldBase {
  kind: 'color'
  default: string
}

export interface UrlField extends FieldBase {
  kind: 'url'
  default: string
  usage: 'link' | 'image'
}

export interface SelectField extends FieldBase {
  kind: 'select'
  default: string
  options: readonly { value: string; label: string }[]
}

export type FieldDefinition = TextField | NumberField | ColorField | UrlField | SelectField

export interface BlockDefinition<T extends BlockType = BlockType> {
  label: string
  description: string
  defaultSpan: number
  fields: { readonly [K in keyof BlockPropsMap[T]]: FieldDefinition }
}

const alignField: SelectField = {
  kind: 'select',
  label: 'Alignment',
  default: 'left',
  options: [
    { value: 'left', label: 'Left' },
    { value: 'center', label: 'Center' },
    { value: 'right', label: 'Right' },
  ],
}

/**
 * One schema per block type. It drives the palette, the properties panel, the
 * defaults, and validation of every edit and import, so they cannot drift apart.
 */
export const BLOCK_DEFINITIONS: { readonly [T in BlockType]: BlockDefinition<T> } = {
  text: {
    label: 'Text',
    description: 'Heading or paragraph',
    defaultSpan: 12,
    fields: {
      content: {
        kind: 'text',
        label: 'Text',
        default: 'Write something here',
        maxLength: MAX_TEXT_LENGTH,
        multiline: true,
      },
      fontSize: {
        kind: 'number',
        label: 'Size',
        default: 18,
        min: 12,
        max: 72,
        step: 1,
        unit: 'px',
      },
      weight: {
        kind: 'select',
        label: 'Weight',
        default: 'regular',
        options: [
          { value: 'regular', label: 'Regular' },
          { value: 'bold', label: 'Bold' },
        ],
      },
      color: { kind: 'color', label: 'Colour', default: '#1c2430' },
      align: alignField,
    },
  },
  image: {
    label: 'Image',
    description: 'Picture from a URL',
    defaultSpan: 6,
    fields: {
      src: { kind: 'url', label: 'Image URL', default: '', usage: 'image' },
      alt: { kind: 'text', label: 'Alt text', default: '', maxLength: 300 },
      width: { kind: 'number', label: 'Size', default: 100, min: 10, max: 100, step: 5, unit: '%' },
      radius: {
        kind: 'number',
        label: 'Corners',
        default: 6,
        min: 0,
        max: 48,
        step: 2,
        unit: 'px',
      },
      align: { ...alignField, default: 'center' },
    },
  },
  button: {
    label: 'Button',
    description: 'Link styled as a button',
    defaultSpan: 4,
    fields: {
      label: { kind: 'text', label: 'Label', default: 'Click me', maxLength: 80 },
      href: { kind: 'url', label: 'Link', default: '', usage: 'link' },
      size: {
        kind: 'select',
        label: 'Size',
        default: 'medium',
        options: [
          { value: 'small', label: 'Small' },
          { value: 'medium', label: 'Medium' },
          { value: 'large', label: 'Large' },
        ],
      },
      background: { kind: 'color', label: 'Background', default: '#0f766e' },
      color: { kind: 'color', label: 'Text colour', default: '#ffffff' },
      align: alignField,
    },
  },
  container: {
    label: 'Container',
    description: 'Groups other blocks',
    defaultSpan: 12,
    fields: {
      background: { kind: 'color', label: 'Background', default: '#eef3f2' },
      padding: {
        kind: 'number',
        label: 'Padding',
        default: 16,
        min: 0,
        max: 64,
        step: 4,
        unit: 'px',
      },
      gap: { kind: 'number', label: 'Gap', default: 12, min: 0, max: 48, step: 4, unit: 'px' },
      radius: {
        kind: 'number',
        label: 'Corners',
        default: 8,
        min: 0,
        max: 48,
        step: 2,
        unit: 'px',
      },
    },
  },
}

export const BLOCK_TYPES = Object.keys(BLOCK_DEFINITIONS) as BlockType[]

/** `hasOwn` rather than `in`, so "constructor" or "toString" are not accepted as types. */
export function isBlockType(value: unknown): value is BlockType {
  return typeof value === 'string' && Object.hasOwn(BLOCK_DEFINITIONS, value)
}

export function getFields(type: BlockType): [string, FieldDefinition][] {
  return Object.entries(BLOCK_DEFINITIONS[type].fields)
}
