import { BookOpen, FileText, Info, UserCheck } from 'lucide-react'
import { motion } from 'motion/react'
import { landingContent } from '../../../config/landing'
import { primaryProduct } from '../../../config/product'
import { Button } from '../../../shared/ui/Button'
import { Container } from '../../../shared/ui/Container'
import { PurchaseButton } from '../../../shared/ui/PurchaseButton'
import { formatMoney } from '../../../shared/utils/currency'
import type { Product } from '../../../types/product'
import { BookMockup } from './BookMockup'

interface HeroProps {
  onPurchaseClick: (product: Product) => void
  onOpenPreview: () => void
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1]

export function Hero({ onPurchaseClick, onOpenPreview }: HeroProps) {
  const product = primaryProduct
  const formattedPrice = formatMoney(product.price)

  return (
    <section
      id="overview"
      aria-labelledby="hero-heading"
      className="relative overflow-x-clip py-12 sm:py-16 lg:py-22"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-16">
          {/* Marketing Content */}
          <div className="flex flex-col items-start gap-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
              className="inline-flex items-center gap-2 rounded-full border border-navy/12 bg-surface px-3 py-1.5 text-[10.5px] font-semibold tracking-[0.11em] text-navy uppercase sm:gap-2.5 sm:px-3.5 sm:text-xs sm:tracking-[0.14em]"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-gold"
              />
              <span>{product.categoryLabel}</span>
            </motion.div>

            <motion.h1
              id="hero-heading"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: EASE_OUT_EXPO }}
              className="text-[clamp(2.35rem,5.2vw,4.25rem)] leading-[1.06] text-navy"
            >
              <span className="block">
                {landingContent.hero.headlineLines[0]}
              </span>{' '}
              <span className="block">
                {landingContent.hero.headlineLines[1]}
              </span>
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16, ease: EASE_OUT_EXPO }}
              className="flex max-w-xl flex-col gap-3"
            >
              <p className="font-display text-lg font-semibold text-navy/90 sm:text-xl">
                {product.title} — {product.subtitle}
              </p>
              <p className="text-base leading-relaxed text-muted sm:text-lg">
                {product.description}
              </p>
            </motion.div>

            {/* Price & Format Strip */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.24, ease: EASE_OUT_EXPO }}
              className="flex flex-wrap items-center gap-x-5 gap-y-2.5 border-y border-navy/10 py-3.5 text-sm text-navy/85"
            >
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-navy sm:text-[1.75rem]">
                  {formattedPrice}
                </span>
                <span className="text-xs font-medium tracking-wide text-muted uppercase">
                  Placeholder price
                </span>
              </div>
              <span
                aria-hidden="true"
                className="hidden h-4 w-px bg-navy/15 sm:inline-block"
              />
              <span className="inline-flex items-center gap-1.5 font-medium">
                <FileText className="h-4 w-4 text-navy/70" aria-hidden="true" />
                <span>Digital {product.format}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <UserCheck
                  className="h-4 w-4 text-navy/70"
                  aria-hidden="true"
                />
                <span>{landingContent.hero.noAccountLabel}</span>
              </span>
            </motion.div>

            {/* Primary & Secondary Actions */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.32, ease: EASE_OUT_EXPO }}
              className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
            >
              <PurchaseButton
                label={`${landingContent.hero.primaryCta} · ${formattedPrice}`}
                size="lg"
                onPurchaseClick={onPurchaseClick}
              />
              <Button variant="secondary" size="lg" onClick={onOpenPreview}>
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{landingContent.hero.secondaryCta}</span>
              </Button>
            </motion.div>

            {/* Honest planned-feature indicator */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.4 }}
              className="flex max-w-xl items-start gap-2 text-xs leading-relaxed text-muted sm:text-sm"
            >
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-navy/60"
                aria-hidden="true"
              />
              <span>{landingContent.hero.plannedNotice}</span>
            </motion.p>
          </div>

          {/* E-book Presentation */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.14, ease: EASE_OUT_EXPO }}
            className="flex flex-col items-center justify-center pt-2 pb-6 lg:py-4"
          >
            <BookMockup product={product} size="hero" animateFloat />
            <p className="mt-8 text-center text-xs tracking-[0.12em] text-muted uppercase">
              {product.editionLabel} · Placeholder Cover
            </p>
          </motion.div>
        </div>
      </Container>
    </section>
  )
}
