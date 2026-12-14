import type { LandingContent } from '../types/landing'
import type { Testimonial } from '../types/product'

/**
 * Genuine customer testimonials only.
 * Leave empty until verified reader feedback is collected; the section hides automatically.
 */
export const testimonials: readonly Testimonial[] = []

export const landingContent: LandingContent = {
  navLinks: [
    { label: 'E-book Overview', href: '#overview' },
    { label: "What's Inside", href: '#whats-inside' },
    { label: 'Preview', href: '#preview' },
    { label: 'FAQ', href: '#faq' },
  ],
  hero: {
    headlineLines: ['Your Next Era', 'Begins Here.'],
    primaryCta: 'Buy Now',
    secondaryCta: 'Preview eBook',
    noAccountLabel: 'No account required',
    plannedNotice:
      'Instant digital access and secure checkout are planned for launch; purchasing is disabled in this Phase 2 preview.',
  },
  benefits: {
    eyebrow: 'Why This Format',
    heading: 'Designed for focused reading, without friction.',
    description:
      'Every part of the PrimeEra reading experience is built around clarity, portability, and straightforward single-edition access.',
    items: [
      {
        id: 'instant-access',
        title: 'Instant Digital Access',
        description:
          'Planned post-checkout delivery straight to your device so you can begin reading without waiting for shipping.',
        icon: 'zap',
        statusNote: 'Planned for checkout release',
      },
      {
        id: 'practical-learning',
        title: 'Practical Learning',
        description:
          'Clear, structured chapters focused on actionable habits, daily routines, and sustained attention rather than filler.',
        icon: 'book-open',
      },
      {
        id: 'secure-payment',
        title: 'Secure Payment',
        description:
          'Checkout will be powered by an encrypted payment gateway integration once live sales open.',
        icon: 'shield-check',
        statusNote: 'Planned for checkout release',
      },
      {
        id: 'no-account',
        title: 'No Account Required',
        description:
          'Designed as a clean guest-first purchase flow with no mandatory sign-ups, subscriptions, or member portals.',
        icon: 'user-check',
      },
    ],
  },
  chapters: {
    eyebrow: "What's Inside",
    heading: 'Six deliberate chapters from clarity to consistency.',
    description:
      'Explore the planned editorial structure of The Next Era—moving step by step from self-audit to durable daily execution.',
    placeholderNotice:
      'Placeholder chapter outline for preview purposes; final titles and summaries may be refined before release.',
  },
  audience: {
    eyebrow: 'Target Readers',
    heading: 'Is This Book for You?',
    description:
      'Written for readers who value calm, practical structure over hype—whether you are resetting your study routine or refining how you work.',
    items: [
      {
        id: 'students',
        title: 'Students seeking better focus',
        description:
          'Build study blocks that resist digital distraction and reduce last-minute cramming.',
        icon: 'graduation-cap',
      },
      {
        id: 'professionals',
        title: 'Professionals improving productivity',
        description:
          'Protect time for deep, high-leverage work amid constant messages and competing priorities.',
        icon: 'briefcase',
      },
      {
        id: 'consistency',
        title: 'People struggling with consistency',
        description:
          'Replace all-or-nothing streaks with steady routines that hold up during demanding weeks.',
        icon: 'repeat',
      },
      {
        id: 'personal-dev',
        title: 'Individuals interested in personal development',
        description:
          'Engage with grounded principles on self-discipline, clarity, and intentional living.',
        icon: 'compass',
      },
      {
        id: 'intentional-habits',
        title: 'Anyone looking to build intentional habits',
        description:
          'Turn abstract goals into calm, repeatable daily actions tailored to your own schedule.',
        icon: 'sparkles',
      },
    ],
  },
  preview: {
    eyebrow: 'Free Preview',
    heading: 'Read inside before you decide.',
    description:
      'Open the interactive reader to inspect the placeholder cover, table of contents, and sample reading pages.',
    ctaLabel: 'Preview eBook',
    placeholderNotice:
      'Sample preview contains placeholder excerpts only. No paid manuscript files are included.',
  },
  pricing: {
    eyebrow: 'Digital Edition',
    heading: 'One clear edition. Everything included.',
    description:
      'Simple single-edition pricing with no tiers, no recurring fees, and no account required.',
    ctaLabel: 'Buy Now',
    noAccountNote: 'No account required · Guest purchase flow',
    plannedNote:
      'Placeholder pricing shown for preview. Live payment and download delivery will be enabled in a later phase.',
  },
  testimonials: {
    eyebrow: 'Reader Perspectives',
    heading: 'Notes from readers.',
  },
  faq: {
    eyebrow: 'Questions & Details',
    heading: 'Frequently asked questions.',
    description:
      'Clear answers on the planned digital edition. Unresolved business policies are explicitly marked as pending confirmation.',
    items: [
      {
        id: 'format',
        question: 'What format is the e-book available in?',
        answer:
          'The Next Era is planned for release as a single, portable PDF edition in English, formatted for comfortable reading across screens.',
      },
      {
        id: 'delivery',
        question: 'How will I receive my e-book?',
        answer:
          'Instant digital download delivery after checkout is planned for the full launch. Automated delivery is not yet active in this Phase 2 landing page preview.',
        isPendingPolicy: true,
      },
      {
        id: 'account',
        question: 'Do I need an account?',
        answer:
          'No. PrimeEra is being built around a guest-only purchase experience, so you will not need to create an account or manage a password.',
      },
      {
        id: 'payment-methods',
        question: 'Which payment methods are supported?',
        answer:
          'Supported payment methods will be finalized when payment gateway integration is implemented in a later phase (pending confirmation).',
        isPendingPolicy: true,
      },
      {
        id: 'mobile-reading',
        question: 'Can I read it on my mobile phone?',
        answer:
          'Yes. As a standard PDF document, it will open in built-in mobile viewers, tablets, e-readers that support PDF, and desktop computers.',
      },
      {
        id: 'lost-link',
        question: 'What happens if I lose my download link?',
        answer:
          'Download link recovery and re-delivery procedures are still being finalized and remain pending confirmation prior to launch.',
        isPendingPolicy: true,
      },
      {
        id: 'refund-policy',
        question: 'What is the refund policy?',
        answer:
          'The official refund policy for digital editions is pending confirmation and will be published prior to enabling live purchases.',
        isPendingPolicy: true,
      },
    ],
  },
  finalCta: {
    eyebrow: 'The Next Era · Digital Edition',
    heading: 'Ready to Begin Your Next Era?',
    description:
      'Start with clarity, build habits that endure, and reclaim calm focus—one intentional day at a time.',
    ctaLabel: 'Buy Now',
    plannedNote:
      'Preview mode active — live checkout will open once payment integration is complete.',
  },
  purchaseNotice: {
    badge: 'Preview Mode · Checkout Not Active',
    title: 'Purchasing is unavailable in this preview',
    description:
      'Checkout, payment processing, and digital delivery are scheduled for a later release phase. No payment information is collected here.',
    details: [
      'Placeholder product details and pricing are shown for layout and experience review.',
      'When live sales open, guest checkout will run without requiring an account.',
    ],
    closeLabel: 'Close preview notice',
  },
}
