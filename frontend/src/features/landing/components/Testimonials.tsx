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
      className="border-t border-navy/8 bg-ivory py-16 sm:py-22"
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
              className="flex flex-col justify-between gap-5 rounded-xl border border-navy/10 bg-surface p-6"
            >
              <blockquote className="text-base leading-relaxed text-navy/90">
                “{item.quote}”
              </blockquote>
              <figcaption className="border-t border-navy/10 pt-4 text-sm">
                <p className="font-display font-semibold text-navy">
                  {item.authorName}
                </p>
                <p className="text-xs text-muted">{item.authorRole}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </section>
  )
}
