import { site } from '../../config/site'

interface WordmarkProps {
  tone?: 'light' | 'dark'
  size?: 'sm' | 'md'
}

export function Wordmark({ tone = 'light', size = 'md' }: WordmarkProps) {
  const isDarkSurface = tone === 'dark'
  const iconSize = size === 'sm' ? 30 : 34

  return (
    <span
      className={`inline-flex items-center gap-2.5 font-display font-extrabold tracking-tight ${
        size === 'sm' ? 'text-xl' : 'text-2xl'
      } ${isDarkSurface ? 'text-ivory' : 'text-navy'}`}
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="9"
          className={
            isDarkSurface
              ? 'fill-ivory/10 stroke-gold/45'
              : 'fill-navy stroke-navy'
          }
          strokeWidth="1.2"
        />
        <path
          d="M7 10Q13 10 18 14Q23 10 29 10V23Q23 23 18 27Q13 23 7 23Z M18 14V27"
          className="stroke-gold"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      <span>{site.name}</span>
    </span>
  )
}
