import { useProduct } from '../ProductContext'
import { m } from 'motion/react'
import { landingContent } from '../../../config/landing'
import { Container } from '../../../shared/ui/Container'
import { Icon } from '../../../shared/ui/Icon'
import { SectionHeading } from '../../../shared/ui/SectionHeading'

export function TargetAudience() {
  const product = useProduct()
  const { eyebrow, heading } = landingContent.audience
  const description = product.readers
    ? product.description
    : landingContent.audience.description
  const items =
    product.readers?.map((title, i) => ({
      title,
      id: title,
      icon: 'compass' as const,
      description: product.chapters[i].outcome,
    })) ?? landingContent.audience.items

  return (
    <section
      aria-labelledby="audience-heading"
      className="border-t border-navy/10 bg-surface py-14 sm:py-22"
    >
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-between gap-6 lg:col-span-5">
            <SectionHeading
              id="audience-heading"
              eyebrow={eyebrow}
              heading={heading}
              description={description}
            />

            <div className="rounded-xl border border-gold/40 bg-ivory p-6">
              <p className="font-display text-sm font-semibold tracking-wide text-navy">
                Built for deliberate progress
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                No complex productivity jargon or extreme routines—just
                practical frameworks designed to fit ordinary schedules.
              </p>
            </div>
          </div>

          <ul className="flex flex-col divide-y divide-navy/12 border-y border-navy/12 lg:col-span-7">
            {items.map((item, index) => (
              <m.li
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={{
                  duration: 0.38,
                  delay: index * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex items-start gap-4 py-5"
              >
                <div className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-navy/15 bg-ivory text-navy">
                  <Icon name={item.icon} className="h-5 w-5" />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="text-base text-navy sm:text-lg">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    {item.description}
                  </p>
                </div>
              </m.li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  )
}
