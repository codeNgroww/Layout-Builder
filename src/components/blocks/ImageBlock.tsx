import { useState } from 'react'
import { useIsPreview } from '../../state/EditorModeContext'
import type { ImageProps } from '../../types/block'
import { toSafeUrl } from '../../utils/sanitize'
import { Icon } from '../ui/Icon'

export function ImageBlock({ src, alt, width, radius, align }: ImageProps) {
  const isPreview = useIsPreview()
  const safeSrc = toSafeUrl(src, 'image')

  if (!safeSrc) {
    return isPreview ? null : <ImageMessage text="Add an image URL in Properties" />
  }
  return (
    <div className="image-row" style={{ textAlign: align }}>
      {/* Keyed by URL so that a new image starts from the loading state. */}
      <LoadingImage key={safeSrc} src={safeSrc} alt={alt} width={width} radius={radius} />
    </div>
  )
}

type LoadingImageProps = Pick<ImageProps, 'src' | 'alt' | 'width' | 'radius'>

function LoadingImage({ src, alt, width, radius }: LoadingImageProps) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading')

  if (status === 'failed') return <ImageMessage text={alt || 'This image could not be loaded'} />
  return (
    <img
      className="image-block"
      data-status={status}
      src={src}
      alt={alt}
      style={{ width: `${width}%`, borderRadius: radius }}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      draggable={false}
      onLoad={() => setStatus('loaded')}
      onError={() => setStatus('failed')}
    />
  )
}

function ImageMessage({ text }: { text: string }) {
  return (
    <div className="image-message">
      <Icon name="image" />
      <span>{text}</span>
    </div>
  )
}
