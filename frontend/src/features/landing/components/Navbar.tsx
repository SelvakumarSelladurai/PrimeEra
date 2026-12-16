import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { Menu, X } from 'lucide-react'
import { Link } from 'react-router'
import { landingContent } from '../../../config/landing'
import { Container } from '../../../shared/ui/Container'
import { PurchaseButton } from '../../../shared/ui/PurchaseButton'
import { Wordmark } from '../../../shared/ui/Wordmark'
import type { Product } from '../../../types/product'

interface NavbarProps {
  onPurchaseClick: (product: Product) => void
  onMenuOpenChange?: (isOpen: boolean) => void
  hasChapters?: boolean
  hasPreview?: boolean
}

export function Navbar({
  onPurchaseClick,
  onMenuOpenChange,
  hasChapters = true,
  hasPreview = true,
}: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const menuToggleRef = useRef<HTMLButtonElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const navLinks = landingContent.navLinks.filter((item) => {
    if (item.href === '#whats-inside' && !hasChapters) return false
    if (item.href === '#preview' && !hasPreview) return false
    return true
  })

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const sentinel = sentinelRef.current
    if (!sentinel) return

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry) {
          setIsScrolled(!entry.isIntersecting)
        }
      },
      { threshold: 0 },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [])

  function setMenuOpen(next: boolean | ((prev: boolean) => boolean)) {
    setIsMobileMenuOpen((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next
      onMenuOpenChange?.(resolved)
      return resolved
    })
  }

  useEffect(() => {
    if (!isMobileMenuOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsMobileMenuOpen(false)
        onMenuOpenChange?.(false)
        menuToggleRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isMobileMenuOpen, onMenuOpenChange])

  return (
    <>
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-4 w-px"
      />
      <header
        className={`sticky top-0 z-40 transition-colors duration-200 ${
          isScrolled
            ? 'border-b border-navy/12 bg-ivory shadow-[0_6px_20px_-16px_rgba(16,27,45,0.22)]'
            : 'border-b border-navy/8 bg-ivory/95 backdrop-blur-xs'
        }`}
      >
        <Container>
          <div className="flex h-18 items-center justify-between gap-4">
            <Link
              to="/"
              aria-label="PrimeEra home"
              className="inline-flex min-h-11 items-center rounded-md focus-visible:outline-offset-4"
            >
              <Wordmark size="sm" />
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-6 lg:flex"
            >
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-11 items-center px-1.5 text-sm font-medium text-navy/85 transition-colors hover:text-navy"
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
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-navy/20 bg-surface text-navy transition-colors hover:bg-ivory lg:hidden"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation"
              aria-label={
                isMobileMenuOpen
                  ? 'Close navigation menu'
                  : 'Open navigation menu'
              }
              onClick={() => setMenuOpen((open) => !open)}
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
            <m.nav
              id="mobile-navigation"
              aria-label="Mobile navigation"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-navy/10 bg-surface lg:hidden"
            >
              <Container className="flex flex-col gap-1 py-4">
                {navLinks.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-lg px-3 text-base font-medium text-navy transition-colors hover:bg-ivory"
                  >
                    {item.label}
                  </a>
                ))}
                <div className="mt-3 border-t border-navy/10 pt-3">
                  <PurchaseButton
                    label={landingContent.hero.primaryCta}
                    fullWidth
                    onPurchaseClick={(product) => {
                      setMenuOpen(false)
                      onPurchaseClick(product)
                    }}
                  />
                </div>
              </Container>
            </m.nav>
          ) : null}
        </AnimatePresence>
      </header>
    </>
  )
}
