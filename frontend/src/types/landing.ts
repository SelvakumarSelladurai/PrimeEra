export type IconName =
  | 'zap'
  | 'book-open'
  | 'shield-check'
  | 'user-check'
  | 'graduation-cap'
  | 'briefcase'
  | 'repeat'
  | 'compass'
  | 'sparkles'

export interface NavLinkItem {
  readonly label: string
  readonly href: string
}

export interface BenefitItem {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly icon: IconName
  readonly statusNote?: string
}

export interface AudienceItem {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly icon: IconName
}

export interface FaqItem {
  readonly id: string
  readonly question: string
  readonly answer: string
  readonly isPendingPolicy?: boolean
}

export interface LegalLinkItem {
  readonly id: string
  readonly label: string
  readonly href: string | null
  readonly statusLabel?: string
}

export interface PurchaseNoticeContent {
  readonly badge: string
  readonly title: string
  readonly description: string
  readonly details: readonly string[]
  readonly closeLabel: string
}

export interface LandingContent {
  readonly navLinks: readonly NavLinkItem[]
  readonly hero: {
    readonly headlineLines: readonly [string, string]
    readonly primaryCta: string
    readonly secondaryCta: string
    readonly noAccountLabel: string
    readonly plannedNotice: string
  }
  readonly benefits: {
    readonly eyebrow: string
    readonly heading: string
    readonly description: string
    readonly items: readonly BenefitItem[]
  }
  readonly chapters: {
    readonly eyebrow: string
    readonly heading: string
    readonly description: string
    readonly placeholderNotice: string
  }
  readonly audience: {
    readonly eyebrow: string
    readonly heading: string
    readonly description: string
    readonly items: readonly AudienceItem[]
  }
  readonly preview: {
    readonly eyebrow: string
    readonly heading: string
    readonly description: string
    readonly ctaLabel: string
    readonly placeholderNotice: string
  }
  readonly pricing: {
    readonly eyebrow: string
    readonly heading: string
    readonly description: string
    readonly ctaLabel: string
    readonly noAccountNote: string
    readonly plannedNote: string
  }
  readonly testimonials: {
    readonly eyebrow: string
    readonly heading: string
  }
  readonly faq: {
    readonly eyebrow: string
    readonly heading: string
    readonly description: string
    readonly items: readonly FaqItem[]
  }
  readonly finalCta: {
    readonly eyebrow: string
    readonly heading: string
    readonly description: string
    readonly ctaLabel: string
    readonly plannedNote: string
  }
  readonly purchaseNotice: PurchaseNoticeContent
}
