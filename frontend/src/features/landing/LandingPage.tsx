import { useState } from 'react'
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
import { PurchaseNoticeModal } from './components/PurchaseNoticeModal'
import { TargetAudience } from './components/TargetAudience'
import { Testimonials } from './components/Testimonials'

export function LandingPage() {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [purchasePreviewProduct, setPurchasePreviewProduct] =
    useState<Product | null>(null)

  function handlePurchaseClick(product: Product) {
    setPurchasePreviewProduct(product)
  }

  return (
    <div id="top" className="min-h-svh bg-ivory text-navy">
      <Navbar onPurchaseClick={handlePurchaseClick} />

      <main>
        <Hero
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
        <Pricing onPurchaseClick={handlePurchaseClick} />
        <Testimonials />
        <FAQ />
        <FinalCTA onPurchaseClick={handlePurchaseClick} />
      </main>

      <Footer />

      <PurchaseNoticeModal
        product={purchasePreviewProduct}
        onClose={() => setPurchasePreviewProduct(null)}
      />
    </div>
  )
}
