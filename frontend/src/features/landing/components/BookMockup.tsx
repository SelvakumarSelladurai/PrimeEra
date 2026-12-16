import { m } from 'motion/react'
import { site } from '../../../config/site'
import type { Product } from '../../../types/product'

interface BookMockupProps {
  product: Product
  size?: 'hero' | 'pricing' | 'preview'
  animateFloat?: boolean
}

const SIZE_CLASSES: Record<NonNullable<BookMockupProps['size']>, string> = {
  hero: 'w-[228px] sm:w-[275px] lg:w-[308px]',
  pricing: 'w-[196px] sm:w-[200px]',
  preview: 'w-[196px] sm:w-[216px]',
}

export function BookMockup({
  product,
  size = 'hero',
  animateFloat = false,
}: BookMockupProps) {
  const isCompact = size !== 'hero'

  const bookCard = product.coverUrl ? (
    <div
      className={`relative mx-auto select-none ${SIZE_CLASSES[size]}`}
      aria-label={`${product.title} cover`}
    >
      <div
        aria-hidden="true"
        className="absolute -bottom-5 left-5 right-3 h-7 rounded-full bg-navy/22 blur-xl"
      />
      <div
        aria-hidden="true"
        className="absolute top-2 bottom-2 -right-2.5 w-4 rounded-r-md border border-navy/15 bg-gradient-to-r from-[#dfd9cc] via-[#f1ede4] to-[#e4ded1] shadow-md"
      />
      <div className="relative aspect-[3/4.2] overflow-hidden rounded-l-sm rounded-r-lg border border-navy/15 bg-navy shadow-[0_24px_48px_-16px_rgba(16,27,45,0.45)]">
        <img
          src={product.coverUrl}
          alt={`${product.title} book cover`}
          className="h-full w-full object-cover"
          loading={size === 'hero' ? 'eager' : 'lazy'}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/25 via-white/5 to-transparent"
        />
      </div>
    </div>
  ) : (
    <div
      className={`relative mx-auto select-none ${SIZE_CLASSES[size]}`}
      role="img"
      aria-label={`${product.title} — ${product.subtitle} (${product.format} edition cover)`}
    >
      <div
        aria-hidden="true"
        className="absolute -bottom-5 left-5 right-3 h-7 rounded-full bg-navy/22 blur-xl"
      />
      <div
        aria-hidden="true"
        className="absolute top-2 bottom-2 -right-2.5 w-4 rounded-r-md border border-navy/15 bg-gradient-to-r from-[#dfd9cc] via-[#f1ede4] to-[#e4ded1] shadow-md"
      />

      <div
        style={{ backgroundColor: product.coverColor }}
        className="relative flex aspect-[3/4.2] flex-col justify-between overflow-hidden rounded-l-sm rounded-r-lg border border-gold/35 bg-navy p-5 text-ivory shadow-[0_24px_48px_-16px_rgba(16,27,45,0.55)] sm:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/35 via-white/5 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-sm border border-gold/25"
        />

        <svg
          aria-hidden="true"
          viewBox="0 0 240 240"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[74%] w-[74%] -translate-x-1/2 -translate-y-1/2 opacity-25"
          fill="none"
        >
          <circle cx="120" cy="120" r="88" stroke="#D6B77A" strokeWidth="0.9" />
          <circle
            cx="120"
            cy="120"
            r="60"
            stroke="#D6B77A"
            strokeWidth="0.7"
            strokeDasharray="3 5"
          />
          <path
            d="M32 138 Q120 72 208 138"
            stroke="#D6B77A"
            strokeWidth="1.1"
          />
          <line
            x1="24"
            y1="138"
            x2="216"
            y2="138"
            stroke="#D6B77A"
            strokeWidth="0.8"
          />
          <circle cx="120" cy="105" r="7" fill="#D6B77A" fillOpacity="0.65" />
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-1 pl-1.5">
          <span className="font-display text-[10px] font-semibold tracking-[0.22em] text-gold uppercase">
            {site.name}
          </span>
          {product.isPlaceholder ? (
            <span className="rounded border border-gold/40 bg-gold/10 px-1.5 py-0.5 text-[9px] font-medium tracking-wider text-ivory uppercase">
              Preview
            </span>
          ) : null}
        </div>

        <div className="relative z-10 my-auto flex flex-col gap-3 pl-1.5">
          <div aria-hidden="true" className="h-0.5 w-10 bg-gold" />
          <p
            className={`font-display font-bold tracking-tight text-ivory ${
              isCompact
                ? 'text-2xl leading-[1.08]'
                : 'text-3xl leading-[1.06] sm:text-[2.15rem]'
            }`}
          >
            {product.title}
          </p>
          <p
            className={`leading-relaxed text-ivory/85 ${
              isCompact ? 'text-[11px]' : 'text-xs sm:text-[13px]'
            }`}
          >
            {product.subtitle}
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-gold/25 pt-3 pl-1.5 text-[10px] tracking-[0.14em] text-gold uppercase">
          <span>{product.format} Edition</span>
          <span>{product.language}</span>
        </div>
      </div>
    </div>
  )

  if (!animateFloat) {
    return bookCard
  }

  return (
    <m.div
      animate={{ y: [0, -6, 0] }}
      transition={{
        duration: 5.5,
        repeat: 4,
        ease: 'easeInOut',
      }}
    >
      {bookCard}
    </m.div>
  )
}
