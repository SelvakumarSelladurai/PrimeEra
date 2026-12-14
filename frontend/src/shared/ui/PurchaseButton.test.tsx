import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { describe, expect, it, vi } from 'vitest'
import { primaryProduct } from '../../config/product'
import { PurchaseNoticeModal } from '../../features/landing/components/PurchaseNoticeModal'
import type { Product } from '../../types/product'
import { PurchaseButton } from './PurchaseButton'

function PurchaseFlowHarness({
  onSelect,
}: {
  onSelect: (product: Product) => void
}) {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <PurchaseButton
          label="Buy Now · ₹199"
          onPurchaseClick={(product) => {
            onSelect(product)
            setSelectedProduct(product)
          }}
        />
        <PurchaseNoticeModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      </MotionConfig>
    </LazyMotion>
  )
}

describe('PurchaseButton', () => {
  it('renders the provided label and triggers centralized purchase notice handling', async () => {
    const user = userEvent.setup()
    const handleSelect = vi.fn()
    render(<PurchaseFlowHarness onSelect={handleSelect} />)

    const button = screen.getByRole('button', { name: /Buy Now · ₹199/i })
    await user.click(button)

    expect(handleSelect).toHaveBeenCalledTimes(1)
    expect(handleSelect).toHaveBeenCalledWith(primaryProduct)
    expect(
      screen.getByRole('heading', {
        name: /Purchasing is unavailable in this preview/i,
      }),
    ).toBeInTheDocument()
  })
})
