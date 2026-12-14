import { site } from '../../config/site'
export function Wordmark() {
  return (
    <div className="flex items-center gap-3 font-display font-extrabold text-2xl tracking-tight">
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="9" className="fill-navy" />
        <path
          d="M7 10Q13 10 18 14Q23 10 29 10V23Q23 23 18 27Q13 23 7 23Z M18 14V27"
          className="stroke-gold"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      {site.name}
    </div>
  )
}
