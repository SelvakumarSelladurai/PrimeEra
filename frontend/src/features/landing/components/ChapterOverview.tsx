import { m } from 'motion/react'
import { landingContent } from '../../../config/landing'
import { Container } from '../../../shared/ui/Container'
import { SectionHeading } from '../../../shared/ui/SectionHeading'
import { useProduct } from '../ProductContext'

export function ChapterOverview() {
  const product = useProduct()
  if (product.chapters.length === 0) {
    return null
  }

  const { eyebrow, heading, description, placeholderNotice } =
    landingContent.chapters

  return (
    <section
      id="whats-inside"
      aria-labelledby="chapters-heading"
      className="py-14 sm:py-22"
    >
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            id="chapters-heading"
            eyebrow={eyebrow}
            heading={heading}
            description={description}
          />
          {product.isPlaceholder ? (
            <p className="max-w-sm rounded-lg border border-navy/12 bg-surface px-4 py-2.5 text-xs leading-relaxed text-ink-muted">
              {placeholderNotice}
            </p>
          ) : null}
        </div>

        <ol className="mt-10 grid grid-cols-1 gap-5 sm:mt-12 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
          {product.chapters.map((chapter, index) => (
            <m.li
              key={`${chapter.number}-${chapter.title}`}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{
                duration: 0.42,
                delay: index * 0.04,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex flex-col justify-between gap-5 rounded-xl border border-navy/12 bg-surface p-6 shadow-[0_10px_30px_-22px_rgba(16,27,45,0.22)]"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold tracking-[0.14em] text-ink-muted">
                    CHAPTER {chapter.number}
                  </span>
                  <span aria-hidden="true" className="h-px w-8 bg-gold" />
                </div>

                <h3 className="text-xl leading-snug text-navy">
                  {chapter.title}
                </h3>

                <p className="text-sm leading-relaxed text-ink-muted">
                  {chapter.description}
                </p>
              </div>

              <div className="border-l-2 border-gold pl-3 text-xs leading-relaxed text-navy">
                <span className="font-semibold">Key outcome: </span>
                <span className="text-ink-muted">{chapter.outcome}</span>
              </div>
            </m.li>
          ))}
        </ol>
      </Container>
    </section>
  )
}
