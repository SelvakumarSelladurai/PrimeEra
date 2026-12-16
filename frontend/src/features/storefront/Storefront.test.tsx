import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProductContext } from '../landing/ProductContext'
import { BookPreview } from '../landing/components/BookPreview'
import type { Category, Product } from '../../types/product'
import { Storefront } from './Storefront'
import * as catalogApi from './api/catalog'

const SAMPLE_CATEGORY: Category = {
  slug: 'mental-wellness',
  name: 'Mental Wellness',
  description: 'Calm clarity',
  publishedBookCount: 1,
}

const SAMPLE_BOOK: Product = {
  id: 'happy-mind',
  slug: 'happy-mind',
  title: 'Happy Mind',
  subtitle: 'Calm Clarity for Everyday Life',
  shortDescription: 'Practical guide for mental clarity.',
  description: 'Full description.',
  category: { slug: 'mental-wellness', name: 'Mental Wellness' },
  authorName: 'PrimeEra Editorial',
  language: 'English',
  categoryLabel: 'Mental Wellness',
  editionLabel: 'Digital Edition',
  isPlaceholder: false,
  format: 'PDF',
  pageCount: null,
  price: { amountMinor: 19900, currency: 'INR' },
  coverColor: '#101B2D',
  coverUrl: null,
  hasPreview: false,
  previewPdfUrl: null,
  featured: true,
  inclusions: ['Complete PDF eBook'],
  targetAudience: [],
  learningOutcomes: [],
  seoTitle: null,
  seoDescription: null,
  chapters: [],
  previewPages: [],
}

function renderStorefront(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <LazyMotion features={domAnimation}>
        <MotionConfig reducedMotion="user">
          <MemoryRouter>{ui}</MemoryRouter>
        </MotionConfig>
      </LazyMotion>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Storefront API integration', () => {
  it('displays branded coming-soon empty state when zero published books exist', async () => {
    vi.spyOn(catalogApi, 'fetchPublicCategories').mockResolvedValue([])
    vi.spyOn(catalogApi, 'fetchPublicProducts').mockResolvedValue([])

    renderStorefront(<Storefront home />)

    expect(
      await screen.findByText('New PrimeEra editions are coming soon.'),
    ).toBeInTheDocument()
  })

  it('displays retry UI when the catalog API fails and recovers on retry', async () => {
    const user = userEvent.setup()
    vi.spyOn(catalogApi, 'fetchPublicCategories').mockResolvedValue([
      SAMPLE_CATEGORY,
    ])
    vi.spyOn(catalogApi, 'fetchPublicProducts')
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce([SAMPLE_BOOK])

    renderStorefront(<Storefront />)

    expect(
      await screen.findByText('Unable to load books right now.'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Retry' }))

    expect(
      await screen.findByRole('heading', { name: 'Happy Mind' }),
    ).toBeInTheDocument()
  })

  it('hides BookPreview section completely when no preview content or PDF exists', () => {
    const { container } = render(
      <ProductContext value={SAMPLE_BOOK}>
        <LazyMotion features={domAnimation}>
          <MotionConfig reducedMotion="user">
            <BookPreview isOpen={false} onOpen={vi.fn()} onClose={vi.fn()} />
          </MotionConfig>
        </LazyMotion>
      </ProductContext>,
    )
    expect(container).toBeEmptyDOMElement()
  })
})
