import type { RefObject } from 'react'
import { BookOpen, FileText, Info, UserCheck } from 'lucide-react'
import { m } from 'motion/react'
import { Link } from 'react-router'
import { landingContent } from '../../../config/landing'
import { Button } from '../../../shared/ui/Button'
import { Container } from '../../../shared/ui/Container'
import { PurchaseButton } from '../../../shared/ui/PurchaseButton'
import { formatMoney } from '../../../shared/utils/currency'
import type { Product } from '../../../types/product'
import { useProduct } from '../ProductContext'
import { BookMockup } from './BookMockup'

interface HeroProps {
  heroBuyRef?: RefObject<HTMLDivElement | null>
  onPurchaseClick: (product: Product) => void
  onOpenPreview: () => void
  hasPreview?: boolean
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1]

export function Hero({
  heroBuyRef,
  onPurchaseClick,
  onOpenPreview,
  hasPreview = true,
}: HeroProps) {
  const product = useProduct()
  const formattedPrice = formatMoney(product.price)

  return (
    <section
      id="overview"
      aria-labelledby="hero-heading"
      className="relative overflow-x-clip py-10 sm:py-16 lg:py-22"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-16">
          {/* Marketing Content */}
          <div className="flex flex-col items-start gap-5 sm:gap-6">
            <m.div
              initial={{ y: 8 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
              className="inline-flex items-center gap-2 rounded-lg border border-navy/15 bg-surface px-3 py-1.5 text-[10.5px] font-semibold tracking-[0.11em] text-navy uppercase sm:gap-2.5 sm:rounded-full sm:px-3.5 sm:text-xs sm:tracking-[0.14em]"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold"
              />
              <span>
                <Link to="/books" className="underline">
                  All books
                </Link>{' '}
                / {product.categoryLabel}
              </span>
            </m.div>

            <m.h1
              id="hero-heading"
              initial={{ y: 10 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
              className="text-[clamp(2.25rem,5.2vw,4.25rem)] leading-[1.06] text-navy"
            >
              {product.title}
            </m.h1>

            <m.div
              initial={{ y: 8 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.4, delay: 0.05, ease: EASE_OUT_EXPO }}
              className="flex max-w-xl flex-col gap-3"
            >
              {product.subtitle ? (
                <p className="font-display text-lg font-semibold text-navy sm:text-xl">
                  {product.subtitle}
                </p>
              ) : null}
              <p className="text-base leading-relaxed text-ink-muted sm:text-lg">
                {product.description}
              </p>
              {product.authorName ? (
                <p className="text-sm font-medium text-navy">
                  By {product.authorName}
                  {product.pageCount ? ` · ${product.pageCount} pages` : ''}
                </p>
              ) : product.pageCount ? (
                <p className="text-sm font-medium text-navy">
                  {product.pageCount} pages
                </p>
              ) : null}
            </m.div>

            {/* Price & Format Strip */}
            <m.div
              initial={{ y: 8 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.4, delay: 0.08, ease: EASE_OUT_EXPO }}
              className="flex flex-wrap items-center gap-x-5 gap-y-2.5 border-y border-navy/12 py-3.5 text-sm text-navy"
            >
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-navy sm:text-[1.75rem]">
                  {formattedPrice}
                </span>
                {product.isPlaceholder ? (
                  <span className="text-xs font-medium tracking-wide text-ink-muted uppercase">
                    Placeholder price
                  </span>
                ) : null}
              </div>
              <span
                aria-hidden="true"
                className="hidden h-4 w-px bg-navy/15 sm:inline-block"
              />
              <span className="inline-flex items-center gap-1.5 font-medium">
                <FileText className="h-4 w-4 text-navy/80" aria-hidden="true" />
                <span>Digital {product.format}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <UserCheck
                  className="h-4 w-4 text-navy/80"
                  aria-hidden="true"
                />
                <span>{landingContent.hero.noAccountLabel}</span>
              </span>
            </m.div>

            {/* Primary & Secondary Actions */}
            <m.div
              ref={heroBuyRef}
              initial={{ y: 8 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.4, delay: 0.12, ease: EASE_OUT_EXPO }}
              className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
            >
              <PurchaseButton
                label={`${landingContent.hero.primaryCta} · ${formattedPrice}`}
                size="lg"
                onPurchaseClick={onPurchaseClick}
              />
              {hasPreview ? (
                <Button variant="secondary" size="lg" onClick={onOpenPreview}>
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{landingContent.hero.secondaryCta}</span>
                </Button>
              ) : null}
            </m.div>

            {/* Honest planned-feature indicator */}
            <p className="flex max-w-xl items-start gap-2 text-xs leading-relaxed text-ink-muted sm:text-sm">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-navy/75"
                aria-hidden="true"
              />
              <span>{landingContent.hero.plannedNotice}</span>
            </p>
          </div>

          {/* E-book Presentation */}
          <m.div
            initial={{ y: 10 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
            className="flex flex-col items-center justify-center pt-2 pb-4 lg:py-4"
          >
            <BookMockup product={product} size="hero" animateFloat />
            <p className="mt-7 text-center text-xs font-medium tracking-[0.12em] text-ink-muted uppercase">
              {product.editionLabel}
              {product.isPlaceholder ? ' · Placeholder Cover' : ''}
            </p>
          </m.div>
        </div>
      </Container>
    </section>
  )
}
