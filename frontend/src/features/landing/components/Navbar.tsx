import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Menu, X } from 'lucide-react'
import { landingContent } from '../../../config/landing'
import { Container } from '../../../shared/ui/Container'
import { PurchaseButton } from '../../../shared/ui/PurchaseButton'
import { Wordmark } from '../../../shared/ui/Wordmark'
import type { Product } from '../../../types/product'

interface NavbarProps {
  onPurchaseClick: (product: Product) => void
}

export function Navbar({ onPurchaseClick }: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const menuToggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    function handleScroll() {
      setIsScrolled(window.scrollY > 16)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    if (!isMobileMenuOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsMobileMenuOpen(false)
        menuToggleRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isMobileMenuOpen])

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 ${
        isScrolled
          ? 'border-b border-navy/12 bg-ivory/95 shadow-[0_8px_24px_-20px_rgba(16,27,45,0.28)] backdrop-blur-sm'
          : 'border-b border-navy/6 bg-ivory/85 backdrop-blur-xs'
      }`}
    >
      <Container>
        <div className="flex h-18 items-center justify-between gap-4">
          <a
            href="#top"
            aria-label="PrimeEra home"
            className="rounded-md focus-visible:outline-offset-4"
          >
            <Wordmark size="sm" />
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 lg:flex"
          >
            {landingContent.navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-navy/80 transition-colors hover:text-navy"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center lg:flex">
            <PurchaseButton
              label={landingContent.hero.primaryCta}
              size="sm"
              onPurchaseClick={onPurchaseClick}
            />
          </div>

          <button
            ref={menuToggleRef}
            type="button"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-navy/15 bg-surface text-navy transition-colors hover:bg-ivory lg:hidden"
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={
              isMobileMenuOpen
                ? 'Close navigation menu'
                : 'Open navigation menu'
            }
            onClick={() => setIsMobileMenuOpen((open) => !open)}
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </Container>

      <AnimatePresence>
        {isMobileMenuOpen ? (
          <motion.nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-navy/10 bg-surface lg:hidden"
          >
            <Container className="flex flex-col gap-1 py-4">
              {landingContent.navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-11 items-center rounded-lg px-3 text-base font-medium text-navy/85 transition-colors hover:bg-ivory hover:text-navy"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-3 border-t border-navy/10 pt-3">
                <PurchaseButton
                  label={landingContent.hero.primaryCta}
                  fullWidth
                  onPurchaseClick={(product) => {
                    setIsMobileMenuOpen(false)
                    onPurchaseClick(product)
                  }}
                />
              </div>
            </Container>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  )
}
