import { lazy, Suspense, useRef, useState } from 'react'
import { ArrowLeft, Eye } from 'lucide-react'
import { Link } from 'react-router'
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
import { ProductContext } from './ProductContext'

const LazyCheckoutModal = lazy(() =>
  import('../checkout/components/CheckoutModal').then((mod) => ({
    default: mod.CheckoutModal,
  })),
)

interface LandingPageProps {
  product: Product
  isAdminPreview?: boolean
  adminProductId?: string
}

export function LandingPage({
  product,
  isAdminPreview = false,
  adminProductId,
}: LandingPageProps) {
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
  const hasChapters = product.chapters.length > 0
  const hasPreview = Boolean(
    product.previewPdfUrl ||
    product.hasPreview ||
    product.previewPages.length > 0,
  )

  function handlePurchaseClick(selectedProduct: Product) {
    setHasOpenedPurchase(true)
    setPurchasePreviewProduct(selectedProduct)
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

        {isAdminPreview ? (
          <div className="border-b border-gold/40 bg-navy px-gutter py-2.5 text-xs text-ivory sm:text-sm">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-medium">
                <Eye className="h-4 w-4 text-gold" aria-hidden="true" />
                <span>
                  Administrator Draft Preview — Not visible on the public
                  storefront. Purchases are disabled.
                </span>
              </div>
              {adminProductId ? (
                <Link
                  to={`/admin/products/${adminProductId}/edit`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-gold/50 px-3 py-1 text-xs font-semibold text-gold hover:bg-gold/10"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Return to Editor</span>
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}

        <Navbar
          onPurchaseClick={handlePurchaseClick}
          onMenuOpenChange={setIsMobileMenuOpen}
          hasChapters={hasChapters}
          hasPreview={hasPreview}
        />

        <main id="main-content" tabIndex={-1} className="outline-none">
          <div id="top" className="sr-only" aria-hidden="true" />
          <Hero
            heroBuyRef={heroBuyRef}
            onPurchaseClick={handlePurchaseClick}
            onOpenPreview={() => setIsPreviewOpen(true)}
            hasPreview={hasPreview}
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
          <LazyCheckoutModal
            product={purchasePreviewProduct}
            isAdminPreview={isAdminPreview}
            onClose={() => setPurchasePreviewProduct(null)}
          />
        </Suspense>
      ) : null}
    </ProductContext>
  )
}
