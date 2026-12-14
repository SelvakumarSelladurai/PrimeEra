import type { Product } from '../types/product.ts'

/**
 * Placeholder catalog configuration for Phase 2.
 * Replace placeholder copy, pricing, and sample excerpts before launch.
 */
export const products: readonly Product[] = [
  {
    id: 'the-next-era',
    slug: 'the-next-era',
    title: 'The Next Era',
    subtitle:
      'A Practical Guide to Building Better Habits, Stronger Focus and a More Intentional Life.',
    description:
      'A structured, distraction-free digital guide designed to help you replace drift with deliberate daily systems, sustained deep focus, and steady personal momentum.',
    categoryLabel: 'Digital Edition · Placeholder Preview',
    editionLabel: 'First Digital Edition · English',
    format: 'PDF',
    language: 'English',
    price: {
      // Stored in integer paise (19900 paise = ₹199)
      amountMinor: 19900,
      currency: 'INR',
    },
    isPlaceholder: true,
    inclusions: [
      'Complete digital e-book in crisp, portable PDF format',
      'Six structured chapters with clear, actionable frameworks',
      'Readable across mobile phones, tablets, and desktop screens',
      'Guest purchase flow — no account or subscription required',
    ],
    chapters: [
      {
        number: '01',
        title: 'Understanding Your Current Era',
        description:
          'Audit where your time, attention, and mental energy actually go so you can establish an honest baseline before making changes.',
        outcome:
          'Identify hidden friction and pinpoint the habits shaping your current trajectory.',
      },
      {
        number: '02',
        title: 'Building Habits That Last',
        description:
          'Move beyond short-lived bursts of willpower by designing small, repeatable cues and environments that make consistency the default.',
        outcome:
          'Create sustainable micro-habits that survive busy weeks and low-energy days.',
      },
      {
        number: '03',
        title: 'Mastering Focus',
        description:
          'Reclaim uninterrupted attention in an always-on digital environment through intentional boundaries and structured deep-work blocks.',
        outcome:
          'Reduce context switching and complete meaningful work with calm concentration.',
      },
      {
        number: '04',
        title: 'Designing Your Daily Routine',
        description:
          'Arrange your mornings, peak focus hours, and evening wind-down around priorities rather than reacting to other people’s urgency.',
        outcome:
          'Build a realistic daily cadence that balances output, rest, and clarity.',
      },
      {
        number: '05',
        title: 'Overcoming Procrastination',
        description:
          'Untangle the emotional resistance and perfectionism behind delay using practical starting rituals and clear next-action framing.',
        outcome:
          'Break inertia quickly and build reliable follow-through on important goals.',
      },
      {
        number: '06',
        title: 'Creating Your Next Era',
        description:
          'Bring together habit systems, focus rhythms, and periodic self-reviews into a personal blueprint you can refine season after season.',
        outcome:
          'Establish a calm, self-correcting system for long-term intentional growth.',
      },
    ],
    previewPages: [
      {
        id: 'preview-cover',
        kind: 'cover',
        label: 'Sample Cover · Placeholder',
        title: 'The Next Era',
        subtitle:
          'A Practical Guide to Building Better Habits, Stronger Focus and a More Intentional Life.',
        paragraphs: [
          'Placeholder digital edition preview prepared for PrimeEra. Final manuscript pagination, cover refinements, and launch details will replace this sample prior to release.',
        ],
      },
      {
        id: 'preview-toc',
        kind: 'toc',
        label: 'Sample Contents · Placeholder',
        title: 'Table of Contents',
        subtitle:
          'Six foundational chapters structured for practical application',
      },
      {
        id: 'preview-excerpt-1',
        kind: 'excerpt',
        label: 'Sample Page 1 · Placeholder Excerpt',
        title: '01. Understanding Your Current Era',
        subtitle: 'Why clarity always comes before change',
        paragraphs: [
          'Most attempts at self-improvement fail before the second week—not because people lack ambition, but because they try to install new routines on top of an unexamined schedule.',
          'Before redesigning your mornings or adopting another productivity tool, pause long enough to observe the era you are currently living in. Notice which defaults quietly claim your best attention.',
          'Change becomes durable the moment you stop relying on sudden bursts of motivation and begin altering the small cues that govern an ordinary Tuesday.',
        ],
        quote:
          'Clarity is not a dramatic reinvention; it is the quiet honesty to see what your days are currently rehearsing.',
      },
      {
        id: 'preview-excerpt-2',
        kind: 'excerpt',
        label: 'Sample Page 2 · Placeholder Excerpt',
        title: '02. Building Habits That Last',
        subtitle: 'Designing for your average day, not your ideal day',
        paragraphs: [
          'Anyone can keep an ambitious routine on a calm Sunday morning. The real test of a habit is how it behaves on a Wednesday evening when work ran late and your energy is low.',
          'Shrink the entry point until resistance disappears. When a practice takes less energy to start than to debate, consistency stops feeling like a daily negotiation.',
          'Over months, small actions executed reliably outperform ambitious plans restarted every Monday.',
        ],
      },
      {
        id: 'preview-excerpt-3',
        kind: 'excerpt',
        label: 'Sample Page 3 · Placeholder Excerpt',
        title: '03. Mastering Focus',
        subtitle: 'Protecting attention as a finite craft',
        paragraphs: [
          'Attention fragments silently. Each brief check of a notification leaves behind a subtle residue that makes deep reading, clear thinking, and deliberate execution harder than they need to be.',
          'Focus is rarely improved by trying harder in the middle of distraction; it is improved by changing the boundary before the session begins.',
          'Define one clear outcome, remove one competing signal, and stay with the work for a bounded window. Calm focus is a trainable environment, not a personality trait.',
        ],
      },
    ],
  },
]

export const primaryProduct: Product = products[0]

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug)
}
