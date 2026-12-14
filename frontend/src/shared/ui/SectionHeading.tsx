interface SectionHeadingProps {
  eyebrow: string
  heading: string
  description?: string
  align?: 'left' | 'center'
  tone?: 'light' | 'dark'
  id?: string
}

export function SectionHeading({
  eyebrow,
  heading,
  description,
  align = 'left',
  tone = 'light',
  id,
}: SectionHeadingProps) {
  const isCenter = align === 'center'
  const isDark = tone === 'dark'

  return (
    <div
      className={`flex flex-col gap-3 ${
        isCenter ? 'mx-auto max-w-2xl items-center text-center' : 'max-w-2xl'
      }`}
    >
      <div
        className={`inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.16em] uppercase ${
          isDark ? 'text-gold' : 'text-ink-muted'
        }`}
      >
        <span aria-hidden="true" className="h-px w-6 bg-gold" />
        <span>{eyebrow}</span>
      </div>
      <h2
        id={id}
        className={`text-[clamp(1.75rem,3.4vw,2.625rem)] leading-[1.14] text-balance ${
          isDark ? 'text-ivory' : 'text-navy'
        }`}
      >
        {heading}
      </h2>
      {description ? (
        <p
          className={`text-base leading-relaxed sm:text-lg ${
            isDark ? 'text-ivory/85' : 'text-ink-muted'
          }`}
        >
          {description}
        </p>
      ) : null}
    </div>
  )
}
