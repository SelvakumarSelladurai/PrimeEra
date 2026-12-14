import { useEffect, useState, type RefObject } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { primaryProduct } from '../../../config/product'
import { PurchaseButton } from '../../../shared/ui/PurchaseButton'
import { formatMoney } from '../../../shared/utils/currency'
import type { Product } from '../../../types/product'

interface StickyPurchaseBarProps {
  heroTriggerRef: RefObject<HTMLElement | null>
  pricingTriggerRef: RefObject<HTMLElement | null>
  finalTriggerRef: RefObject<HTMLElement | null>
  footerRef: RefObject<HTMLElement | null>
  isSuspended: boolean
  onPurchaseClick: (product: Product) => void
}

export function StickyPurchaseBar({
  heroTriggerRef,
  pricingTriggerRef,
  finalTriggerRef,
  footerRef,
  isSuspended,
  onPurchaseClick,
}: StickyPurchaseBarProps) {
  const [isMobileViewport, setIsMobileViewport] = useState(false)
  const [hasPassedHero, setHasPassedHero] = useState(false)
  const [isCompetingTargetVisible, setIsCompetingTargetVisible] =
    useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return

    const mediaQuery = window.matchMedia('(max-width: 767px)')
    const syncViewport = () => setIsMobileViewport(mediaQuery.matches)

    syncViewport()
    mediaQuery.addEventListener('change', syncViewport)
    return () => mediaQuery.removeEventListener('change', syncViewport)
  }, [])

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return

    const heroTarget = heroTriggerRef.current
    const pricingTarget = pricingTriggerRef.current
    const finalTarget = finalTriggerRef.current
    const footerTarget = footerRef.current

    const competingTargets = new Set<Element>()

    const observer = new IntersectionObserver(
      (entries) => {
        let competingChanged = false

        for (const entry of entries) {
          if (entry.target === heroTarget) {
            const passed =
              !entry.isIntersecting && entry.boundingClientRect.top < 0
            setHasPassedHero(passed)
          } else {
            if (entry.isIntersecting) {
              competingTargets.add(entry.target)
            } else {
              competingTargets.delete(entry.target)
            }
            competingChanged = true
          }
        }

        if (competingChanged) {
          setIsCompetingTargetVisible(competingTargets.size > 0)
        }
      },
      { threshold: 0.05 },
    )

    if (heroTarget) observer.observe(heroTarget)
    if (pricingTarget) observer.observe(pricingTarget)
    if (finalTarget) observer.observe(finalTarget)
    if (footerTarget) observer.observe(footerTarget)

    return () => observer.disconnect()
  }, [heroTriggerRef, pricingTriggerRef, finalTriggerRef, footerRef])

  const shouldDisplay =
    isMobileViewport &&
    hasPassedHero &&
    !isCompetingTargetVisible &&
    !isSuspended

  const product = primaryProduct
  const formattedPrice = formatMoney(product.price)

  return (
    <AnimatePresence>
      {shouldDisplay ? (
        <m.aside
          aria-label="Quick purchase bar"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-0 z-30 border-t border-navy/15 bg-surface/96 px-4 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-16px_rgba(16,27,45,0.28)] backdrop-blur-sm md:hidden"
        >
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-navy">
                {product.title}
              </p>
              <p className="text-xs font-semibold text-ink-muted">
                {formattedPrice} · {product.format}
              </p>
            </div>

            <PurchaseButton
              label="Buy Now"
              size="sm"
              onPurchaseClick={onPurchaseClick}
              className="shrink-0"
            />
          </div>
        </m.aside>
      ) : null}
    </AnimatePresence>
  )
}
