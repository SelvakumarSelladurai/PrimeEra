import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { landingContent } from '../../../config/landing'
import { Container } from '../../../shared/ui/Container'
import { SectionHeading } from '../../../shared/ui/SectionHeading'

export function FAQ() {
  const [openId, setOpenId] = useState<string | null>(
    landingContent.faq.items[0]?.id ?? null,
  )

  function toggleItem(id: string) {
    setOpenId((current) => (current === id ? null : id))
  }

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-t border-navy/8 bg-ivory py-16 sm:py-22"
    >
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading
              id="faq-heading"
              eyebrow={landingContent.faq.eyebrow}
              heading={landingContent.faq.heading}
              description={landingContent.faq.description}
            />
          </div>

          <div className="divide-y divide-navy/12 border-y border-navy/12 lg:col-span-7">
            {landingContent.faq.items.map((item) => {
              const isOpen = openId === item.id
              const buttonId = `faq-trigger-${item.id}`
              const panelId = `faq-panel-${item.id}`

              return (
                <div key={item.id}>
                  <h3 className="text-base font-semibold sm:text-lg">
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleItem(item.id)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left text-navy transition-colors hover:text-navy/80"
                    >
                      <span className="flex flex-wrap items-center gap-2.5">
                        <span>{item.question}</span>
                        {item.isPendingPolicy ? (
                          <span className="rounded border border-navy/15 bg-surface px-2 py-0.5 text-[11px] font-medium text-muted">
                            Pending confirmation
                          </span>
                        ) : null}
                      </span>
                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                        className="shrink-0 text-navy/70"
                      >
                        <ChevronDown className="h-5 w-5" aria-hidden="true" />
                      </motion.span>
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{
                          duration: 0.24,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="overflow-hidden"
                      >
                        <p className="pb-5 text-sm leading-relaxed text-muted sm:text-base">
                          {item.answer}
                        </p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </div>
      </Container>
    </section>
  )
}
