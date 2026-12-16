import { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { Button } from '../../../shared/ui/Button'
import { Modal } from '../../../shared/ui/Modal'
import { useProduct } from '../ProductContext'
import { BookMockup } from './BookMockup'

const LazyPdfPreviewReader = lazy(() =>
  import('./PdfPreviewReader').then((mod) => ({
    default: mod.PdfPreviewReader,
  })),
)

interface BookPreviewModalProps {
  isOpen: boolean
  onClose: () => void
}

export function BookPreviewModal({ isOpen, onClose }: BookPreviewModalProps) {
  const [pageIndex, setPageIndex] = useState(0)
  const product = useProduct()
  const isRealPdf = Boolean(product.previewPdfUrl)
  const pages = product.previewPages
  const totalPages = pages.length
  const currentPage = pages[pageIndex] ?? pages[0]

  useEffect(() => {
    if (!isOpen || isRealPdf || totalPages <= 1) return

    function handleArrowKeys(event: KeyboardEvent) {
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        setPageIndex((prev) => Math.min(prev + 1, totalPages - 1))
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setPageIndex((prev) => Math.max(prev - 1, 0))
      }
    }

    document.addEventListener('keydown', handleArrowKeys)
    return () => document.removeEventListener('keydown', handleArrowKeys)
  }, [isOpen, isRealPdf, totalPages])

  function handleClose() {
    setPageIndex(0)
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      titleId="book-preview-modal-title"
      descriptionId="book-preview-modal-notice"
      maxWidthClass="max-w-3xl"
    >
      <div className="flex flex-col">
        {/* Reader Header */}
        <div className="flex items-start justify-between gap-4 border-b border-navy/10 bg-ivory px-5 py-4 sm:px-7">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase">
              {isRealPdf
                ? 'Free Sample PDF'
                : (currentPage?.label ?? 'Sample Preview')}
            </span>
            <h3
              id="book-preview-modal-title"
              className="text-lg text-navy sm:text-xl"
            >
              {product.title} —{' '}
              {isRealPdf ? 'Sample Preview' : 'Interactive Sample'}
            </h3>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close e-book preview"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-navy/20 bg-surface text-navy transition-colors hover:bg-navy hover:text-ivory"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Disclosure Banner */}
        <div
          id="book-preview-modal-notice"
          className="border-b border-gold/35 bg-gold/15 px-5 py-2.5 text-xs font-medium text-navy sm:px-7"
        >
          {isRealPdf
            ? 'Free Sample Preview — Selected sample pages only; the complete paid PDF remains private.'
            : 'Placeholder Preview Material — For demonstration only; no paid PDF files are exposed.'}
        </div>

        {isRealPdf && product.previewPdfUrl ? (
          <Suspense
            fallback={
              <div className="flex min-h-[340px] items-center justify-center p-8 text-sm text-ink-muted">
                Preparing sample reader…
              </div>
            }
          >
            <LazyPdfPreviewReader
              url={product.previewPdfUrl}
              title={product.title}
            />
          </Suspense>
        ) : currentPage ? (
          <>
            <div className="min-h-[320px] px-5 py-7 sm:min-h-[380px] sm:px-9 sm:py-9">
              <AnimatePresence mode="wait">
                <m.div
                  key={currentPage.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                >
                  {currentPage.kind === 'cover' ? (
                    <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:items-center sm:gap-8 sm:text-left">
                      <div className="shrink-0">
                        <BookMockup product={product} size="pricing" />
                      </div>
                      <div className="flex flex-col gap-3">
                        <span className="text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
                          Sample Cover
                        </span>
                        <h4 className="text-2xl text-navy sm:text-3xl">
                          {currentPage.title}
                        </h4>
                        {currentPage.subtitle ? (
                          <p className="text-base font-medium text-navy">
                            {currentPage.subtitle}
                          </p>
                        ) : null}
                        {currentPage.paragraphs?.map((paragraph) => (
                          <p
                            key={paragraph}
                            className="text-sm leading-relaxed text-ink-muted"
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {currentPage.kind === 'toc' ? (
                    <div className="mx-auto max-w-xl">
                      <h4 className="text-2xl text-navy">
                        {currentPage.title}
                      </h4>
                      {currentPage.subtitle ? (
                        <p className="mt-1.5 text-sm text-ink-muted">
                          {currentPage.subtitle}
                        </p>
                      ) : null}
                      <ol className="mt-6 divide-y divide-navy/12 border-y border-navy/12">
                        {product.chapters.map((chapter) => (
                          <li
                            key={chapter.number}
                            className="flex items-baseline justify-between gap-4 py-3 text-sm sm:text-base"
                          >
                            <div className="flex items-baseline gap-3">
                              <span className="font-display font-bold text-ink-muted">
                                {chapter.number}
                              </span>
                              <span className="font-medium text-navy">
                                {chapter.title}
                              </span>
                            </div>
                            <span className="text-xs font-medium text-ink-muted">
                              Sample
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  ) : null}

                  {currentPage.kind === 'excerpt' ? (
                    <article className="mx-auto flex max-w-prose flex-col gap-4">
                      <div className="border-b border-navy/12 pb-3">
                        <h4 className="text-2xl text-navy">
                          {currentPage.title}
                        </h4>
                        {currentPage.subtitle ? (
                          <p className="mt-1 text-sm font-medium text-ink-muted">
                            {currentPage.subtitle}
                          </p>
                        ) : null}
                      </div>

                      {currentPage.paragraphs?.map((paragraph) => (
                        <p
                          key={paragraph}
                          className="text-base leading-[1.75] text-navy/90"
                        >
                          {paragraph}
                        </p>
                      ))}

                      {currentPage.quote ? (
                        <blockquote className="mt-2 border-l-2 border-gold bg-ivory px-4 py-3 text-sm leading-relaxed font-medium text-navy italic">
                          “{currentPage.quote}”
                        </blockquote>
                      ) : null}
                    </article>
                  ) : null}
                </m.div>
              </AnimatePresence>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 bg-ivory px-5 py-4 sm:px-7">
              <Button
                variant="secondary"
                size="sm"
                disabled={pageIndex === 0}
                onClick={() => setPageIndex((prev) => Math.max(prev - 1, 0))}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </Button>

              <span
                role="status"
                aria-live="polite"
                className="text-xs font-semibold tracking-wider text-navy uppercase sm:text-sm"
              >
                Page {pageIndex + 1} of {totalPages}
              </span>

              <Button
                variant="primary"
                size="sm"
                disabled={pageIndex === totalPages - 1}
                onClick={() =>
                  setPageIndex((prev) => Math.min(prev + 1, totalPages - 1))
                }
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </>
        ) : null}
      </div>
    </Modal>
  )
}
