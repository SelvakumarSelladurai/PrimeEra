import type { RefObject } from 'react'
import { Check, FileText, UserCheck } from 'lucide-react'
import { m } from 'motion/react'
import { landingContent } from '../../../config/landing'
import { Container } from '../../../shared/ui/Container'
import { PurchaseButton } from '../../../shared/ui/PurchaseButton'
import { SectionHeading } from '../../../shared/ui/SectionHeading'
import { formatMoney } from '../../../shared/utils/currency'
import type { Product } from '../../../types/product'
import { useProduct } from '../ProductContext'
import { BookMockup } from './BookMockup'

interface PricingProps {
  pricingBuyRef?: RefObject<HTMLDivElement | null>
  onPurchaseClick: (product: Product) => void
}

export function Pricing({ pricingBuyRef, onPurchaseClick }: PricingProps) {
  const product = useProduct()
  const formattedPrice = formatMoney(product.price)

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="border-t border-navy/10 bg-surface py-14 sm:py-22"
    >
      <Container>
        <SectionHeading
          id="pricing-heading"
          align="center"
          eyebrow={landingContent.pricing.eyebrow}
          heading={landingContent.pricing.heading}
          description={landingContent.pricing.description}
        />

        <m.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-10 max-w-4xl overflow-hidden rounded-2xl border border-navy/15 bg-ivory shadow-[0_24px_60px_-32px_rgba(16,27,45,0.3)] sm:mt-12"
        >
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left visual column */}
            <div className="flex flex-col items-center justify-center gap-5 border-b border-navy/10 bg-navy p-7 text-ivory sm:p-8 md:col-span-5 md:border-r md:border-b-0">
              <BookMockup product={product} size="pricing" />
              <div className="flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3.5 py-1 text-xs font-medium text-gold">
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {product.format} Format · {product.language}
                </span>
              </div>
            </div>

            {/* Right offer details */}
            <div className="flex flex-col justify-between gap-6 p-6 sm:p-9 md:col-span-7">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-navy/12 pb-4">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
                      Single Digital Edition
                    </p>
                    <h3 className="mt-1 text-2xl text-navy sm:text-3xl">
                      {product.title}
                    </h3>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-display text-3xl font-extrabold text-navy sm:text-4xl">
                      {formattedPrice}
                    </p>
                    {product.isPlaceholder ? (
                      <p className="text-xs font-medium text-ink-muted">
                        Placeholder price
                      </p>
                    ) : null}
                  </div>
                </div>

                {product.subtitle ? (
                  <p className="text-sm leading-relaxed text-ink-muted">
                    {product.subtitle}
                  </p>
                ) : null}

                {product.inclusions.length > 0 ? (
                  <ul className="flex flex-col gap-2.5 pt-1">
                    {product.inclusions.map((inclusion) => (
                      <li
                        key={inclusion}
                        className="flex items-start gap-2.5 text-sm text-navy"
                      >
                        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold/30 text-navy">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span>{inclusion}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div
                ref={pricingBuyRef}
                className="flex flex-col gap-3 border-t border-navy/12 pt-5"
              >
                <PurchaseButton
                  label={`${landingContent.pricing.ctaLabel} · ${formattedPrice}`}
                  size="lg"
                  fullWidth
                  onPurchaseClick={onPurchaseClick}
                />

                <div className="flex items-center justify-center gap-2 text-xs font-medium text-navy">
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{landingContent.pricing.noAccountNote}</span>
                </div>

                <p className="text-center text-xs leading-relaxed text-ink-muted">
                  {landingContent.pricing.plannedNote}
                </p>
              </div>
            </div>
          </div>
        </m.div>
      </Container>
    </section>
  )
}
