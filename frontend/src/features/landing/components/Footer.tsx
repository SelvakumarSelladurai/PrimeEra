import { Mail } from 'lucide-react'
import { landingContent } from '../../../config/landing'
import { site } from '../../../config/site'
import { Container } from '../../../shared/ui/Container'
import { Wordmark } from '../../../shared/ui/Wordmark'

function InstagramIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0 text-gold"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t border-ivory/10 bg-navy py-14 text-ivory">
      <Container>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand summary */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            <Wordmark tone="dark" size="sm" />
            <p className="font-display text-sm font-semibold text-gold">
              {site.tagline}
            </p>
            <p className="max-w-sm text-sm leading-relaxed text-ivory/70">
              {site.publisherSummary}
            </p>
          </div>

          {/* Quick navigation */}
          <div className="flex flex-col gap-3 lg:col-span-2">
            <h2 className="text-xs font-semibold tracking-[0.16em] text-gold uppercase">
              Explore
            </h2>
            <ul className="flex flex-col gap-2 text-sm text-ivory/75">
              {landingContent.navLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="transition-colors hover:text-ivory"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="flex flex-col gap-3 lg:col-span-3">
            <h2 className="text-xs font-semibold tracking-[0.16em] text-gold uppercase">
              Connect
            </h2>
            <ul className="flex flex-col gap-2.5 text-sm text-ivory/75">
              <li className="flex items-center gap-2">
                <InstagramIcon />
                {site.instagramUrl ? (
                  <a
                    href={site.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-ivory"
                  >
                    Instagram
                  </a>
                ) : (
                  <span>Instagram — Pending confirmation</span>
                )}
              </li>
              <li className="flex items-center gap-2">
                <Mail
                  className="h-4 w-4 shrink-0 text-gold"
                  aria-hidden="true"
                />
                {site.contactEmail ? (
                  <a
                    href={`mailto:${site.contactEmail}`}
                    className="transition-colors hover:text-ivory"
                  >
                    {site.contactEmail}
                  </a>
                ) : (
                  <span>Contact email — Pending confirmation</span>
                )}
              </li>
            </ul>
          </div>

          {/* Policies */}
          <div className="flex flex-col gap-3 lg:col-span-2">
            <h2 className="text-xs font-semibold tracking-[0.16em] text-gold uppercase">
              Policies
            </h2>
            <ul className="flex flex-col gap-2 text-sm text-ivory/75">
              {site.legalLinks.map((item) => (
                <li key={item.id}>
                  {item.href ? (
                    <a
                      href={item.href}
                      className="transition-colors hover:text-ivory"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <span className="text-ivory/65">
                      {item.label}{' '}
                      <span className="text-xs text-ivory/50">
                        ({item.statusLabel})
                      </span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-ivory/10 pt-6 text-xs text-ivory/60 sm:flex-row sm:items-center">
          <p>
            © {currentYear} {site.name}. All rights reserved.
          </p>
          <p>
            Phase 2 preview — placeholder edition details; checkout not yet
            active.
          </p>
        </div>
      </Container>
    </footer>
  )
}
