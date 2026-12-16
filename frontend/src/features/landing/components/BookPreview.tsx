import { lazy, Suspense, useState } from 'react'
import { BookOpen } from 'lucide-react'
import { landingContent } from '../../../config/landing'
import { Button } from '../../../shared/ui/Button'
import { Container } from '../../../shared/ui/Container'
import { SectionHeading } from '../../../shared/ui/SectionHeading'
import { useProduct } from '../ProductContext'
import { BookMockup } from './BookMockup'

const LazyBookPreviewModal = lazy(() =>
  import('./BookPreviewModal').then((mod) => ({
    default: mod.BookPreviewModal,
  })),
)

interface BookPreviewProps {
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
}

export function BookPreview({ isOpen, onOpen, onClose }: BookPreviewProps) {
  const [hasOpened, setHasOpened] = useState(false)
  const product = useProduct()

  const hasPreviewContent = Boolean(
    product.previewPdfUrl ||
    product.hasPreview ||
    product.previewPages.length > 0,
  )

  if (!hasPreviewContent) {
    return null
  }

  function handleOpen() {
    setHasOpened(true)
    onOpen()
  }

  return (
    <section
      id="preview"
      aria-labelledby="preview-heading"
      className="py-14 sm:py-22"
    >
      <Container>
        <div className="rounded-2xl border border-navy/12 bg-surface p-6 shadow-[0_20px_50px_-30px_rgba(16,27,45,0.28)] sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="flex flex-col items-start gap-6 lg:col-span-7">
              <SectionHeading
                id="preview-heading"
                eyebrow={landingContent.preview.eyebrow}
                heading={landingContent.preview.heading}
                description={landingContent.preview.description}
              />

              <div className="w-full rounded-xl border border-navy/12 bg-ivory p-5">
                <p className="text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
                  Included in the sample reader
                </p>
                <ul className="mt-3 grid grid-cols-1 gap-2 text-sm text-navy sm:grid-cols-2">
                  {product.previewPdfUrl ? (
                    <>
                      <li>• Authentic sample PDF pages</li>
                      <li>• Mobile &amp; desktop page viewer</li>
                      <li>• Keyboard arrow navigation</li>
                      <li>• Instant in-browser inspection</li>
                    </>
                  ) : (
                    <>
                      <li>• Sample cover presentation</li>
                      <li>• Full chapter contents list</li>
                      <li>• Sample excerpt pages</li>
                      <li>• Keyboard &amp; mobile reader view</li>
                    </>
                  )}
                </ul>
              </div>

              <div className="flex flex-col items-start gap-3">
                <Button variant="primary" size="lg" onClick={handleOpen}>
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{landingContent.preview.ctaLabel}</span>
                </Button>
                <p className="text-xs leading-relaxed text-ink-muted">
                  {product.isPlaceholder
                    ? landingContent.preview.placeholderNotice
                    : 'Free sample pages only. Complete paid edition is delivered after checkout.'}
                </p>
              </div>
            </div>

            <div className="flex justify-center lg:col-span-5">
              <BookMockup product={product} size="preview" />
            </div>
          </div>
        </div>
      </Container>

      {hasOpened || isOpen ? (
        <Suspense fallback={null}>
          <LazyBookPreviewModal isOpen={isOpen} onClose={onClose} />
        </Suspense>
      ) : null}
    </section>
  )
}
