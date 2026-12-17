export type IconName =
  | 'upload'
  | 'download'
  | 'sparkles'
  | 'photo'
  | 'video'
  | 'sliders'
  | 'sun'
  | 'info'
  | 'play'
  | 'pause'
  | 'plus'
  | 'trash'
  | 'arrow-up'
  | 'arrow-down'
  | 'layers'
  | 'clock'

const iconPaths: Record<IconName, string> = {
  upload: 'M12 16V4m0 0L7 9m5-5 5 5M4 20h16',
  download: 'M12 4v12m0 0 5-5m-5 5-5-5M4 20h16',
  sparkles: 'M12 3l1.7 6.3L20 12l-6.3 2.7L12 21l-2.7-6.3L3 12l6.3-2.7L12 3zm7-1v4m-2-2h4',
  photo: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5m-5-8h.01',
  video: 'M4 6h11v12H4zM15 10l5-3v10l-5-3z',
  sliders: 'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-5 2v4',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0-6v3m0 14v3M4.93 4.93l2.12 2.12m9.9 9.9 2.12 2.12M2 12h3m14 0h3M4.93 19.07l2.12-2.12m9.9-9.9 2.12-2.12',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-14v.01M12 11v5',
  play: 'm7 4 13 8-13 8z',
  pause: 'M8 5v14m8-14v14',
  plus: 'M12 5v14m-7-7h14',
  trash: 'M4 7h16m-10 4v6m4-6v6M6 7l1 14h10l1-14m-9 0V4h6v3',
  'arrow-up': 'm6 14 6-6 6 6',
  'arrow-down': 'm6 10 6 6 6-6',
  layers: 'm12 3 9 5-9 5-9-5 9-5zm-9 9 9 5 9-5m-18 5 9 5 9-5',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-16v6l4 2',
}

type IconProps = {
  name: IconName
  size?: number
}

export function Icon({ name, size = 16 }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={iconPaths[name]} />
    </svg>
  )
}
