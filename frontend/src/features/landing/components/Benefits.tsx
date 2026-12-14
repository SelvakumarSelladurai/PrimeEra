import { motion } from 'motion/react'
import { landingContent } from '../../../config/landing'
import { Container } from '../../../shared/ui/Container'
import { Icon } from '../../../shared/ui/Icon'
import { SectionHeading } from '../../../shared/ui/SectionHeading'

export function Benefits() {
  const { eyebrow, heading, description, items } = landingContent.benefits

  return (
    <section
      aria-labelledby="benefits-heading"
      className="border-y border-navy/8 bg-surface py-16 sm:py-20"
    >
      <Container>
        <SectionHeading
          id="benefits-heading"
          eyebrow={eyebrow}
          heading={heading}
          description={description}
        />

        <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-8 border-t border-navy/10 pt-10 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, index) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{
                duration: 0.42,
                delay: index * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex flex-col gap-3"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gold/40 bg-ivory text-navy">
                <Icon name={item.icon} className="h-5 w-5" />
              </div>

              <div className="flex flex-col gap-1.5">
                <h3 className="text-lg text-navy">{item.title}</h3>
                <p className="text-sm leading-relaxed text-muted">
                  {item.description}
                </p>
              </div>

              {item.statusNote ? (
                <p className="mt-auto pt-1 text-xs font-medium text-navy/65">
                  {item.statusNote}
                </p>
              ) : null}
            </motion.article>
          ))}
        </div>
      </Container>
    </section>
  )
}
