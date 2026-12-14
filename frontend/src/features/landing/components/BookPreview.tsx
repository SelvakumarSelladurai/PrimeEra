import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BookOpen, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { landingContent } from '../../../config/landing'
import { primaryProduct } from '../../../config/product'
import { Button } from '../../../shared/ui/Button'
import { Container } from '../../../shared/ui/Container'
import { Modal } from '../../../shared/ui/Modal'
import { SectionHeading } from '../../../shared/ui/SectionHeading'
import { BookMockup } from './BookMockup'

interface BookPreviewProps {
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
}

export function BookPreview({ isOpen, onOpen, onClose }: BookPreviewProps) {
  const [pageIndex, setPageIndex] = useState(0)
  const product = primaryProduct
  const pages = product.previewPages
  const totalPages = pages.length
  const currentPage = pages[pageIndex] ?? pages[0]

  useEffect(() => {
    if (!isOpen) return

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
  }, [isOpen, totalPages])

  function handleOpen() {
    setPageIndex(0)
    onOpen()
  }

  return (
    <section
      id="preview"
      aria-labelledby="preview-heading"
      className="py-16 sm:py-22"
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

              <div className="w-full rounded-xl border border-navy/10 bg-ivory p-5">
                <p className="text-xs font-semibold tracking-[0.14em] text-navy/65 uppercase">
                  Included in the sample reader
                </p>
                <ul className="mt-3 grid grid-cols-1 gap-2 text-sm text-navy/85 sm:grid-cols-2">
                  <li>• Sample cover presentation</li>
                  <li>• Full 6-chapter contents list</li>
                  <li>• Three placeholder sample pages</li>
                  <li>• Keyboard &amp; mobile reader view</li>
                </ul>
              </div>

              <div className="flex flex-col items-start gap-3">
                <Button variant="primary" size="lg" onClick={handleOpen}>
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{landingContent.preview.ctaLabel}</span>
                </Button>
                <p className="text-xs leading-relaxed text-muted">
                  {landingContent.preview.placeholderNotice}
                </p>
              </div>
            </div>

            <div className="flex justify-center lg:col-span-5">
              <BookMockup product={product} size="preview" />
            </div>
          </div>
        </div>
      </Container>

      <Modal
        isOpen={isOpen}
        onClose={onClose}
        titleId="book-preview-modal-title"
        maxWidthClass="max-w-3xl"
      >
        <div className="flex flex-col">
          {/* Reader Header */}
          <div className="flex items-start justify-between gap-4 border-b border-navy/10 bg-ivory px-5 py-4 sm:px-7">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold tracking-[0.16em] text-navy/65 uppercase">
                {currentPage.label}
              </span>
              <h3
                id="book-preview-modal-title"
                className="text-lg text-navy sm:text-xl"
              >
                {product.title} — Interactive Sample
              </h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close e-book preview"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-navy/15 bg-surface text-navy transition-colors hover:bg-navy hover:text-ivory"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Placeholder Disclosure Banner */}
          <div className="border-b border-gold/30 bg-gold/12 px-5 py-2.5 text-xs font-medium text-navy sm:px-7">
            Placeholder Preview Material — For demonstration only; no paid PDF
            files are exposed.
          </div>

          {/* Reader Body */}
          <div className="min-h-[340px] px-5 py-7 sm:min-h-[390px] sm:px-9 sm:py-9">
            <AnimatePresence mode="wait">
              <motion.div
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
                      <span className="text-xs font-semibold tracking-[0.14em] text-navy/65 uppercase">
                        Sample Cover
                      </span>
                      <h4 className="text-2xl text-navy sm:text-3xl">
                        {currentPage.title}
                      </h4>
                      {currentPage.subtitle ? (
                        <p className="text-base font-medium text-navy/85">
                          {currentPage.subtitle}
                        </p>
                      ) : null}
                      {currentPage.paragraphs?.map((paragraph) => (
                        <p
                          key={paragraph}
                          className="text-sm leading-relaxed text-muted"
                        >
                          {paragraph}
                        </p>
                      ))}
                    </div>
                  </div>
                ) : null}

                {currentPage.kind === 'toc' ? (
                  <div className="mx-auto max-w-xl">
                    <h4 className="text-2xl text-navy">{currentPage.title}</h4>
                    {currentPage.subtitle ? (
                      <p className="mt-1.5 text-sm text-muted">
                        {currentPage.subtitle}
                      </p>
                    ) : null}
                    <ol className="mt-6 divide-y divide-navy/10 border-y border-navy/10">
                      {product.chapters.map((chapter) => (
                        <li
                          key={chapter.number}
                          className="flex items-baseline justify-between gap-4 py-3 text-sm sm:text-base"
                        >
                          <div className="flex items-baseline gap-3">
                            <span className="font-display font-bold text-navy/55">
                              {chapter.number}
                            </span>
                            <span className="font-medium text-navy">
                              {chapter.title}
                            </span>
                          </div>
                          <span className="text-xs text-muted">Sample</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : null}

                {currentPage.kind === 'excerpt' ? (
                  <article className="mx-auto flex max-w-prose flex-col gap-4">
                    <div className="border-b border-navy/10 pb-3">
                      <h4 className="text-2xl text-navy">
                        {currentPage.title}
                      </h4>
                      {currentPage.subtitle ? (
                        <p className="mt-1 text-sm font-medium text-muted">
                          {currentPage.subtitle}
                        </p>
                      ) : null}
                    </div>

                    {currentPage.paragraphs?.map((paragraph) => (
                      <p
                        key={paragraph}
                        className="text-base leading-[1.75] text-navy/85"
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
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Reader Footer Controls */}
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
              aria-live="polite"
              className="text-xs font-semibold tracking-wider text-navy/75 uppercase sm:text-sm"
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
        </div>
      </Modal>
    </section>
  )
}
