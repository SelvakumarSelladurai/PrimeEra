export type CurrencyCode = 'INR' | 'USD'

export type EbookFormat = 'PDF'

export interface Money {
  /** Monetary amount stored in integer minor units (e.g. paise for INR). */
  readonly amountMinor: number
  readonly currency: CurrencyCode
}

export interface BookChapter {
  readonly number: string
  readonly title: string
  readonly description: string
  readonly outcome: string
}

export type PreviewPageKind = 'cover' | 'toc' | 'excerpt'

export interface BookPreviewPage {
  readonly id: string
  readonly kind: PreviewPageKind
  readonly label: string
  readonly title: string
  readonly subtitle?: string
  readonly paragraphs?: readonly string[]
  readonly quote?: string
}

export interface Product {
  readonly category: Category
  readonly coverColor: string
  readonly featured: boolean
  readonly readers?: readonly string[]
  readonly id: string
  readonly slug: string
  readonly title: string
  readonly subtitle: string
  readonly description: string
  readonly categoryLabel: string
  readonly editionLabel: string
  readonly format: EbookFormat
  readonly language: string
  readonly price: Money
  readonly isPlaceholder: boolean
  readonly inclusions: readonly string[]
  readonly chapters: readonly BookChapter[]
  readonly previewPages: readonly BookPreviewPage[]
}

export interface Testimonial {
  readonly id: string
  readonly quote: string
  readonly authorName: string
  readonly authorRole: string
}

export interface Category {
  slug: string
  name: string
}
