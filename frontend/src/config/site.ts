import type { LegalLinkItem } from '../types/landing'

function normalizeOptionalString(value: string | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

const legalLinks: readonly LegalLinkItem[] = [
  {
    id: 'privacy',
    label: 'Privacy Policy',
    href: null,
    statusLabel: 'Pending confirmation',
  },
  {
    id: 'terms',
    label: 'Terms & Conditions',
    href: null,
    statusLabel: 'Pending confirmation',
  },
  {
    id: 'refund',
    label: 'Refund Policy',
    href: null,
    statusLabel: 'Pending confirmation',
  },
]

export const site = {
  name: import.meta.env.VITE_SITE_NAME?.trim() || 'PrimeEra',
  tagline: 'Your Next Era Begins Here.',
  publisherSummary:
    'Independent digital publishing focused on intentional habits, calm focus, and practical self-leadership.',
  contactEmail: normalizeOptionalString(undefined),
  instagramUrl: normalizeOptionalString(undefined),
  legalLinks,
} as const
