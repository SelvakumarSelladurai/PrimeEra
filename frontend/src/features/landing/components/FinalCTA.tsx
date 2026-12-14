import type { RefObject } from 'react'
import { m } from 'motion/react'
import { landingContent } from '../../../config/landing'
import { primaryProduct } from '../../../config/product'
import { Container } from '../../../shared/ui/Container'
import { PurchaseButton } from '../../../shared/ui/PurchaseButton'
import { SectionHeading } from '../../../shared/ui/SectionHeading'
import { formatMoney } from '../../../shared/utils/currency'
import type { Product } from '../../../types/product'

interface FinalCTAProps {
  finalBuyRef?: RefObject<HTMLDivElement | null>
  onPurchaseClick: (product: Product) => void
}

export function FinalCTA({ finalBuyRef, onPurchaseClick }: FinalCTAProps) {
  const product = primaryProduct
  const formattedPrice = formatMoney(product.price)

  return (
    <section
      aria-labelledby="final-cta-heading"
      className="relative overflow-hidden bg-navy py-16 text-ivory sm:py-24"
    >
      {/* Subtle architectural gold linework */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/45 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full border border-gold/15"
      />

      <Container className="relative z-10">
        <m.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center"
        >
          <SectionHeading
            id="final-cta-heading"
            align="center"
            tone="dark"
            eyebrow={landingContent.finalCta.eyebrow}
            heading={landingContent.finalCta.heading}
            description={landingContent.finalCta.description}
          />

          <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-ivory/90">
            <span className="font-display text-2xl font-bold text-gold">
              {formattedPrice}
            </span>
            <span aria-hidden="true" className="text-ivory/50">
              ·
            </span>
            <span>{product.format} Digital Edition</span>
            <span aria-hidden="true" className="text-ivory/50">
              ·
            </span>
            <span>No account required</span>
          </div>

          <div ref={finalBuyRef}>
            <PurchaseButton
              label={`${landingContent.finalCta.ctaLabel} · ${formattedPrice}`}
              variant="gold"
              size="lg"
              onPurchaseClick={onPurchaseClick}
            />
          </div>

          <p className="text-xs text-ivory/80">
            {landingContent.finalCta.plannedNote}
          </p>
        </m.div>
      </Container>
    </section>
  )
}
