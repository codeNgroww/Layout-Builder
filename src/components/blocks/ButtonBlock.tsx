import { useIsPreview } from '../../state/EditorModeContext'
import type { ButtonProps } from '../../types/block'
import { toSafeUrl } from '../../utils/sanitize'

export function ButtonBlock({ label, href, size, background, color, align }: ButtonProps) {
  const isPreview = useIsPreview()
  const safeHref = toSafeUrl(href, 'link')
  const appearance = { className: 'button-block', 'data-size': size, style: { background, color } }

  // Not a real link while editing, so a click selects the block instead of leaving.
  return (
    <div className="button-row" style={{ textAlign: align }}>
      {isPreview && safeHref ? (
        <a {...appearance} href={safeHref} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      ) : (
        <span {...appearance}>{label || 'Button'}</span>
      )}
    </div>
  )
}
