import { Info, X } from 'lucide-react'
import { landingContent } from '../../../config/landing'
import { Button } from '../../../shared/ui/Button'
import { Modal } from '../../../shared/ui/Modal'
import { formatMoney } from '../../../shared/utils/currency'
import type { Product } from '../../../types/product'

interface PurchaseNoticeModalProps {
  product: Product | null
  onClose: () => void
}

export function PurchaseNoticeModal({
  product,
  onClose,
}: PurchaseNoticeModalProps) {
  const notice = landingContent.purchaseNotice

  return (
    <Modal
      isOpen={product !== null}
      onClose={onClose}
      titleId="purchase-notice-title"
      maxWidthClass="max-w-md"
    >
      {product ? (
        <div className="flex flex-col gap-5 p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-navy/12 bg-ivory px-3 py-1 text-xs font-semibold tracking-wide text-navy">
              <Info className="h-3.5 w-3.5 text-navy/70" aria-hidden="true" />
              <span>{notice.badge}</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={notice.closeLabel}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-navy/15 text-navy transition-colors hover:bg-ivory"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <h3 id="purchase-notice-title" className="text-xl text-navy">
              {notice.title}
            </h3>
            <p className="text-sm leading-relaxed text-muted">
              {notice.description}
            </p>
          </div>

          <div className="rounded-xl border border-navy/10 bg-ivory p-4 text-sm">
            <p className="font-display font-semibold text-navy">
              {product.title} · {formatMoney(product.price)} ({product.format})
            </p>
            <ul className="mt-2 flex flex-col gap-1.5 text-xs leading-relaxed text-muted">
              {notice.details.map((detail) => (
                <li key={detail}>• {detail}</li>
              ))}
            </ul>
          </div>

          <div className="flex justify-end">
            <Button variant="primary" size="md" fullWidth onClick={onClose}>
              {notice.closeLabel}
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
