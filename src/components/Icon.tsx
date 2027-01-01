const PATHS = {
  home: 'M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z',
  dictionary: 'M5 5.500A2.500 2.500 0 0 1 7.500 3H19v18H7.500A2.500 2.500 0 0 1 5 18.500zM5 18.500A2.500 2.500 0 0 1 7.500 16H19M9 7.500h6',
  practice: 'M8 8V4h12v12h-4M4 8h12v12H4z',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  search: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L20 20',
  sort: 'M8 5v14M8 19l-3.500-3.500M8 19l3.500-3.500M16 19V5M16 5l-3.500 3.500M16 5l3.500 3.500',
  bookmark: 'M6.500 4h11v16L12 16l-5.500 4z',
  play: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
  stop: 'M7 7h10v10H7z',
  alert: 'M12 7.500v5.500M12 16.500v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
} as const

type IconProps = { name: keyof typeof PATHS; isFilled?: boolean; slot?: string }

/** Decorative: the text or label next to it says the same. */
export function Icon({ name, isFilled = false, slot }: IconProps) {
  return (
    <svg
      slot={slot}
      className={isFilled ? 'icon icon-filled' : 'icon'}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
