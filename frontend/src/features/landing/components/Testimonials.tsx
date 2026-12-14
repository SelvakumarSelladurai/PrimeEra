import { landingContent, testimonials } from '../../../config/landing'
import { Container } from '../../../shared/ui/Container'
import { SectionHeading } from '../../../shared/ui/SectionHeading'
import type { Testimonial } from '../../../types/product'

interface TestimonialsProps {
  items?: readonly Testimonial[]
}

export function Testimonials({ items = testimonials }: TestimonialsProps) {
  if (items.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="testimonials-heading"
      className="border-t border-navy/10 bg-ivory py-14 sm:py-22"
    >
      <Container>
        <SectionHeading
          id="testimonials-heading"
          align="center"
          eyebrow={landingContent.testimonials.eyebrow}
          heading={landingContent.testimonials.heading}
        />

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <figure
              key={item.id}
              className="flex flex-col justify-between gap-5 rounded-xl border border-navy/12 bg-surface p-6"
            >
              <blockquote className="text-base leading-relaxed text-navy">
                “{item.quote}”
              </blockquote>
              <figcaption className="border-t border-navy/10 pt-4 text-sm">
                <p className="font-display font-semibold text-navy">
                  {item.authorName}
                </p>
                <p className="text-xs font-medium text-ink-muted">
                  {item.authorRole}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </section>
  )
}
