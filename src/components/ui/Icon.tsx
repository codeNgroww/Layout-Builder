import type { BlockType } from '../../types/block'

type IconName =
  | BlockType
  | 'grip'
  | 'duplicate'
  | 'trash'
  | 'undo'
  | 'redo'
  | 'close'
  | 'desktop'
  | 'tablet'
  | 'mobile'

const PATHS: Record<IconName, string> = {
  text: 'M4 5V3.5h12V5M10 3.5v13M7.5 16.5h5',
  image: 'M3 4h14v12H3zM3 13l4-4 4 4 2-2 4 4M13 7.5h.01',
  button: 'M2.5 6.5h15v7h-15zM7 10h6',
  container: 'M3 3h14v14H3zM6 6h8v3H6zM6 11h3.5v3H6z',
  grip: 'M7.5 5h.01M12.5 5h.01M7.5 10h.01M12.5 10h.01M7.5 15h.01M12.5 15h.01',
  duplicate: 'M7 7h9.5v9.5H7zM13 7V3.5H3.5V13H7',
  trash: 'M3.5 5.5h13M8 5.5v-2h4v2M5.5 5.5l.7 11h7.6l.7-11',
  undo: 'M7 4 3.5 7.5 7 11M3.5 7.5H12a4.5 4.5 0 0 1 0 9H8',
  redo: 'M13 4l3.5 3.5L13 11M16.5 7.5H8a4.5 4.5 0 0 0 0 9h4',
  close: 'M5 5l10 10M15 5 5 15',
  desktop: 'M2.5 4h15v9.5h-15zM7 17h6M10 13.5V17',
  tablet: 'M4.5 2.5h11v15h-11zM9 15h2',
  mobile: 'M6 2.5h8v15H6zM9.5 15h1',
}

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'grip' ? 2.4 : 1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
