import { motion } from 'motion/react'
import { landingContent } from '../../../config/landing'
import { primaryProduct } from '../../../config/product'
import { Container } from '../../../shared/ui/Container'
import { SectionHeading } from '../../../shared/ui/SectionHeading'

export function ChapterOverview() {
  const { eyebrow, heading, description, placeholderNotice } =
    landingContent.chapters

  return (
    <section
      id="whats-inside"
      aria-labelledby="chapters-heading"
      className="py-16 sm:py-22"
    >
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            id="chapters-heading"
            eyebrow={eyebrow}
            heading={heading}
            description={description}
          />
          <p className="max-w-sm rounded-lg border border-navy/10 bg-surface px-4 py-2.5 text-xs leading-relaxed text-muted">
            {placeholderNotice}
          </p>
        </div>

        <ol className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {primaryProduct.chapters.map((chapter, index) => (
            <motion.li
              key={chapter.number}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{
                duration: 0.44,
                delay: index * 0.05,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex flex-col justify-between gap-5 rounded-xl border border-navy/10 bg-surface p-6 shadow-[0_10px_30px_-22px_rgba(16,27,45,0.22)]"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold tracking-[0.14em] text-navy/60">
                    CHAPTER {chapter.number}
                  </span>
                  <span aria-hidden="true" className="h-px w-8 bg-gold" />
                </div>

                <h3 className="text-xl leading-snug text-navy">
                  {chapter.title}
                </h3>

                <p className="text-sm leading-relaxed text-muted">
                  {chapter.description}
                </p>
              </div>

              <div className="border-l-2 border-gold pl-3 text-xs leading-relaxed text-navy/85">
                <span className="font-semibold text-navy">Key outcome: </span>
                <span>{chapter.outcome}</span>
              </div>
            </motion.li>
          ))}
        </ol>
      </Container>
    </section>
  )
}
