import { ArrowRight } from 'lucide-react'
import { useProduct } from '../../features/landing/ProductContext'
import type { Product } from '../../types/product'
import { Button } from './Button'

interface PurchaseButtonProps {
  label?: string
  product?: Product
  variant?: 'primary' | 'gold' | 'secondary'
  size?: 'sm' | 'md' | 'lg'
  fullWidth?: boolean
  className?: string
  onPurchaseClick: (product: Product) => void
}

export function PurchaseButton({
  label = 'Buy Now',
  product,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  onPurchaseClick,
}: PurchaseButtonProps) {
  const selected = useProduct()
  return (
    <Button
      variant={variant}
      size={size}
      fullWidth={fullWidth}
      className={className}
      onClick={() => onPurchaseClick(product ?? selected)}
    >
      <span>{label}</span>
      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
    </Button>
  )
}
