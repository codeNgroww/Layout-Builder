export type Align = 'left' | 'center' | 'right'

export interface TextProps {
  content: string
  fontSize: number
  weight: 'regular' | 'bold'
  color: string
  align: Align
}

export interface ImageProps {
  src: string
  alt: string
  width: number
  radius: number
  align: Align
}

export interface ButtonProps {
  label: string
  href: string
  size: 'small' | 'medium' | 'large'
  background: string
  color: string
  align: Align
}

export interface ContainerProps {
  background: string
  padding: number
  gap: number
  radius: number
}

export interface BlockPropsMap {
  text: TextProps
  image: ImageProps
  button: ButtonProps
  container: ContainerProps
}

export type BlockType = keyof BlockPropsMap
export type BlockId = string

/** `null` is the canvas root. */
export type ParentId = BlockId | null

export interface BlockOf<T extends BlockType> {
  readonly id: BlockId
  readonly type: T
  readonly parentId: ParentId
  /** Width in grid columns, 1 to GRID_COLUMNS. */
  readonly span: number
  readonly props: Readonly<BlockPropsMap[T]>
  /** Always empty unless `type` is `container`. */
  readonly childIds: readonly BlockId[]
}

/** Discriminated union over every block type. */
export type Block = { [T in BlockType]: BlockOf<T> }[BlockType]

/**
 * Normalized layout tree. Blocks are stored by id, so updating one leaves every
 * other block's object identity (and therefore its rendered component) untouched.
 */
export interface Layout {
  readonly rootIds: readonly BlockId[]
  readonly blocks: Readonly<Record<BlockId, Block>>
}

export type PropValue = string | number
