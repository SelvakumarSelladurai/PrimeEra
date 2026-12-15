import { ProductContext } from './ProductContext'
import { lazy, Suspense, useRef, useState } from 'react'
import type { Product } from '../../types/product'
import { Benefits } from './components/Benefits'
import { BookPreview } from './components/BookPreview'
import { ChapterOverview } from './components/ChapterOverview'
import { FAQ } from './components/FAQ'
import { FinalCTA } from './components/FinalCTA'
import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { Navbar } from './components/Navbar'
import { Pricing } from './components/Pricing'
import { StickyPurchaseBar } from './components/StickyPurchaseBar'
import { TargetAudience } from './components/TargetAudience'
import { Testimonials } from './components/Testimonials'

const LazyPurchaseNoticeModal = lazy(() =>
  import('./components/PurchaseNoticeModal').then((mod) => ({
    default: mod.PurchaseNoticeModal,
  })),
)

export function LandingPage({ product }: { product: Product }) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [hasOpenedPurchase, setHasOpenedPurchase] = useState(false)
  const [purchasePreviewProduct, setPurchasePreviewProduct] =
    useState<Product | null>(null)

  const heroBuyRef = useRef<HTMLDivElement>(null)
  const pricingBuyRef = useRef<HTMLDivElement>(null)
  const finalBuyRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLElement>(null)

  const isAnyModalOpen = isPreviewOpen || purchasePreviewProduct !== null

  function handlePurchaseClick(product: Product) {
    setHasOpenedPurchase(true)
    setPurchasePreviewProduct(product)
  }

  return (
    <ProductContext value={product}>
      <div id="app-shell" className="relative min-h-svh bg-ivory text-navy">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-ivory focus:shadow-lg"
        >
          Skip to main content
        </a>

        <Navbar
          onPurchaseClick={handlePurchaseClick}
          onMenuOpenChange={setIsMobileMenuOpen}
        />

        <main id="main-content" tabIndex={-1} className="outline-none">
          <div id="top" className="sr-only" aria-hidden="true" />
          <Hero
            heroBuyRef={heroBuyRef}
            onPurchaseClick={handlePurchaseClick}
            onOpenPreview={() => setIsPreviewOpen(true)}
          />
          <Benefits />
          <ChapterOverview />
          <TargetAudience />
          <BookPreview
            isOpen={isPreviewOpen}
            onOpen={() => setIsPreviewOpen(true)}
            onClose={() => setIsPreviewOpen(false)}
          />
          <Pricing
            pricingBuyRef={pricingBuyRef}
            onPurchaseClick={handlePurchaseClick}
          />
          <Testimonials />
          <FAQ />
          <FinalCTA
            finalBuyRef={finalBuyRef}
            onPurchaseClick={handlePurchaseClick}
          />
        </main>

        <Footer footerRef={footerRef} />

        <StickyPurchaseBar
          heroTriggerRef={heroBuyRef}
          pricingTriggerRef={pricingBuyRef}
          finalTriggerRef={finalBuyRef}
          footerRef={footerRef}
          isSuspended={isAnyModalOpen || isMobileMenuOpen}
          onPurchaseClick={handlePurchaseClick}
        />
      </div>

      {hasOpenedPurchase || purchasePreviewProduct ? (
        <Suspense fallback={null}>
          <LazyPurchaseNoticeModal
            product={purchasePreviewProduct}
            onClose={() => setPurchasePreviewProduct(null)}
          />
        </Suspense>
      ) : null}
    </ProductContext>
  )
}
