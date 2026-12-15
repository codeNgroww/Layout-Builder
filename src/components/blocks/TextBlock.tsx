import type { CSSProperties } from 'react'
import { useIsPreview } from '../../state/EditorModeContext'
import type { TextProps } from '../../types/block'

/** Content is rendered as a text node, so React escapes any markup in it. */
export function TextBlock({ content, fontSize, weight, color, align }: TextProps) {
  const isPreview = useIsPreview()
  const style = {
    '--font-size': `${fontSize}px`,
    color,
    textAlign: align,
    fontWeight: weight === 'bold' ? 700 : 400,
  } as CSSProperties

  if (content.trim() === '' && !isPreview) {
    return <p className="text-block text-block--empty">Empty text</p>
  }
  return (
    <p className="text-block" style={style}>
      {content}
    </p>
  )
}
