import { Link } from 'react-router'
import { site } from '../../config/site'
import { Container } from '../../shared/ui/Container'
import { Wordmark } from '../../shared/ui/Wordmark'
import { Footer } from '../landing/components/Footer'

export type LegalKind = 'privacy' | 'terms' | 'refund'

interface LegalSection {
  readonly heading: string
  readonly body: string
}

interface LegalDocument {
  readonly title: string
  readonly summary: string
  readonly sections: readonly LegalSection[]
}

const DOCUMENTS: Record<LegalKind, LegalDocument> = {
  privacy: {
    title: 'Privacy Policy',
    summary:
      'PrimeEra collects only the minimal details required to process single-edition digital book orders and deliver protected PDF download links.',
    sections: [
      {
        heading: 'Information We Collect',
        body: 'When you purchase an eBook as a guest, we collect your full name and email address to issue your order receipt and protected download link. We do not create customer accounts or store payment card numbers on our servers.',
      },
      {
        heading: 'Payment Processing',
        body: 'All checkout payments are processed through Razorpay in Indian Rupees (INR). We store only order amounts, gateway order/payment references, and payment status updates.',
      },
      {
        heading: 'Download Security & Cookies',
        body: 'Download links use cryptographically hashed, expiring tokens and record download timestamps to prevent abuse. Public browsing uses no tracking cookies; HttpOnly session cookies apply strictly to the owner administration portal.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    summary:
      'By purchasing or downloading a digital edition from PrimeEra, you agree to personal, non-commercial use of the supplied PDF.',
    sections: [
      {
        heading: 'Digital License',
        body: 'Each purchase grants a single-reader, non-transferable license for personal reading across your own devices. Redistribution, resale, or public uploading of paid PDF files is prohibited.',
      },
      {
        heading: 'Access & Link Limits',
        body: 'Protected download links remain active for a limited validity window and download count. If you misplace a link or change devices, you may request a fresh link through the self-service recovery page using your checkout email.',
      },
      {
        heading: 'Pricing & Availability',
        body: 'All prices are listed and charged in Indian Rupees (INR). PrimeEra may update catalog listings, prices, or editions at any time without affecting completed orders.',
      },
    ],
  },
  refund: {
    title: 'Refund Policy',
    summary:
      'Digital eBooks are delivered immediately after payment confirmation via protected PDF download.',
    sections: [
      {
        heading: 'Digital Delivery Policy',
        body: 'Because full digital PDF access is unlocked immediately upon purchase, completed downloads are generally non-refundable once the file has been accessed.',
      },
      {
        heading: 'Duplicate Charges & Technical Issues',
        body: 'If you experienced a duplicate charge, failed delivery, or unreadable file, reach out with your order ID and checkout email so we can reissue access or process a verified refund through Razorpay.',
      },
      {
        heading: 'Refund Processing',
        body: 'Approved refunds are initiated back to your original payment method via Razorpay, and associated download tokens for that order are automatically deactivated.',
      },
    ],
  },
}

export function LegalPage({ kind }: { kind: LegalKind }) {
  const doc = DOCUMENTS[kind]

  return (
    <div className="flex min-h-svh flex-col bg-ivory text-navy">
      <header className="border-b border-navy/10 bg-ivory">
        <Container className="flex min-h-18 items-center justify-between gap-4">
          <Link to="/" className="inline-flex min-h-11 items-center">
            <Wordmark size="sm" />
          </Link>
          <Link
            to="/books"
            className="inline-flex min-h-11 items-center rounded-lg border border-navy/20 px-4 py-2 text-sm font-semibold text-navy hover:bg-surface"
          >
            Browse Books
          </Link>
        </Container>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 py-12 outline-none sm:py-16"
      >
        <Container className="max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-ink-muted uppercase">
            {site.name} Policies
          </p>
          <h1 className="mt-3 text-3xl text-navy sm:text-4xl">{doc.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-ink-muted">
            {doc.summary}
          </p>

          <div className="mt-8 flex flex-col gap-6 rounded-2xl border border-navy/12 bg-surface p-6 sm:p-8">
            {doc.sections.map((section) => (
              <section key={section.heading} className="flex flex-col gap-2">
                <h2 className="text-xl text-navy">{section.heading}</h2>
                <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                  {section.body}
                </p>
              </section>
            ))}

            <section className="border-t border-navy/10 pt-5 text-sm text-ink-muted">
              <p>
                {site.contactEmail ? (
                  <>
                    Questions about this policy? Contact{' '}
                    <a
                      href={`mailto:${site.contactEmail}`}
                      className="font-semibold text-navy underline underline-offset-4"
                    >
                      {site.contactEmail}
                    </a>
                    .
                  </>
                ) : (
                  <>
                    Need to recover a purchased download? Use the{' '}
                    <Link
                      to="/resend-download"
                      className="font-semibold text-navy underline underline-offset-4"
                    >
                      self-service download link recovery page
                    </Link>
                    .
                  </>
                )}
              </p>
            </section>
          </div>
        </Container>
      </main>

      <Footer storefront />
    </div>
  )
}
