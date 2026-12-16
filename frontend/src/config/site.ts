import type { LegalLinkItem } from '../types/landing'

function normalizeOptionalString(value: string | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function normalizeOptionalHttpsUrl(value: string | undefined): string | null {
  const trimmed = value?.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' ? parsed.toString() : null
  } catch {
    return null
  }
}

const legalLinks: readonly LegalLinkItem[] = [
  {
    id: 'privacy',
    label: 'Privacy Policy',
    href: '/privacy',
  },
  {
    id: 'terms',
    label: 'Terms & Conditions',
    href: '/terms',
  },
  {
    id: 'refund',
    label: 'Refund Policy',
    href: '/refund-policy',
  },
]

export const site = {
  name: import.meta.env.VITE_SITE_NAME?.trim() || 'PrimeEra',
  tagline: 'Your Next Era Begins Here.',
  publisherSummary:
    'Independent digital publishing focused on intentional habits, calm focus, and practical self-leadership.',
  contactEmail: normalizeOptionalString(import.meta.env.VITE_CONTACT_EMAIL),
  instagramUrl: normalizeOptionalHttpsUrl(import.meta.env.VITE_INSTAGRAM_URL),
  legalLinks,
} as const
