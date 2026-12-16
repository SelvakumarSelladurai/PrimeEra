import type { Page } from '@playwright/test'
import { createSamplePdfBuffer, createSamplePngBuffer } from './sampleFiles.ts'

const SAMPLE_CATEGORIES = [
  {
    slug: 'personal-development',
    title: 'Personal Development',
    description: 'Practical guides for building better daily habits and focus.',
    published_book_count: 1,
  },
  {
    slug: 'mental-wellness',
    title: 'Mental Wellness',
    description: 'Calm, structured clarity exercises for everyday life.',
    published_book_count: 1,
  },
  {
    slug: 'lifestyle',
    title: 'Lifestyle',
    description: 'Intentional living frameworks for busy readers.',
    published_book_count: 1,
  },
]

const SAMPLE_BOOKS = [
  {
    slug: 'the-next-era',
    title: 'The Next Era',
    subtitle:
      'A Practical Guide to Building Better Habits, Stronger Focus and a More Intentional Life.',
    short_description:
      'A structured digital guide for redesigning your daily habits and protecting focused attention.',
    description:
      'The Next Era offers six focused chapters on habit design, deep concentration, and intentional weekly routines.',
    category: 'personal-development',
    category_title: 'Personal Development',
    author_name: 'PrimeEra Editorial',
    price_minor: 19900,
    currency: 'INR',
    language: 'English',
    edition: 'Digital Edition',
    format: 'PDF',
    page_count: 84,
    cover_color: '#101B2D',
    featured: true,
    cover_url: '/api/v1/products/the-next-era/cover',
    has_preview: true,
    preview_pdf_url: '/api/v1/products/the-next-era/preview',
    inclusions: [
      'Complete digital PDF eBook',
      'Six structured focus and habit chapters',
      'Weekly reflection prompts',
    ],
    target_audience: [
      {
        title: 'Students Seeking Deeper Focus',
        description:
          'Study consistently without last-minute overwhelm or distraction loops.',
        icon: 'graduation-cap',
      },
      {
        title: 'Working Professionals',
        description:
          'Protect high-value deep work hours in demanding schedules.',
        icon: 'briefcase',
      },
    ],
    learning_outcomes: ['Build sustainable daily habits'],
    seo_title: null,
    seo_description: null,
    published_at: '2026-01-15T00:00:00Z',
    chapters: [
      {
        position: 1,
        title: 'Understanding Your Current Era',
        description: 'Audit existing routines and energy drains clearly.',
        outcome: 'Map the recurring habits shaping your current week.',
      },
      {
        position: 2,
        title: 'Building Habits That Last',
        description: 'Replace fragile motivation with reliable cues.',
        outcome: 'Establish a repeatable baseline routine.',
      },
    ],
  },
  {
    slug: 'happy-mind',
    title: 'Happy Mind',
    subtitle: 'Quiet mental clutter through simple daily pauses.',
    short_description: 'Structured breathing and reflection rituals.',
    description: 'Practical exercises for calmer days.',
    category: 'mental-wellness',
    category_title: 'Mental Wellness',
    author_name: 'PrimeEra Editorial',
    price_minor: 14900,
    currency: 'INR',
    language: 'English',
    edition: 'Digital Edition',
    format: 'PDF',
    page_count: 64,
    cover_color: '#18362B',
    featured: false,
    cover_url: '/api/v1/products/happy-mind/cover',
    has_preview: true,
    preview_pdf_url: '/api/v1/products/happy-mind/preview',
    inclusions: ['Complete digital PDF eBook'],
    target_audience: [],
    learning_outcomes: [],
    seo_title: null,
    seo_description: null,
    published_at: '2026-01-10T00:00:00Z',
    chapters: [
      {
        position: 1,
        title: 'A Minute of Quiet',
        description: 'Start the morning without immediate screen fatigue.',
        outcome: 'Anchor calmer attention.',
      },
    ],
  },
  {
    slug: 'better-lifestyle',
    title: 'Better Lifestyle',
    subtitle: 'Design a grounded rhythm across work and rest.',
    short_description: 'Intentional weekly planning templates.',
    description: 'Create margin and energy across your week.',
    category: 'lifestyle',
    category_title: 'Lifestyle',
    author_name: 'PrimeEra Editorial',
    price_minor: 29900,
    currency: 'INR',
    language: 'English',
    edition: 'Digital Edition',
    format: 'PDF',
    page_count: 96,
    cover_color: '#2B221A',
    featured: false,
    cover_url: '/api/v1/products/better-lifestyle/cover',
    has_preview: false,
    preview_pdf_url: null,
    inclusions: ['Complete digital PDF eBook'],
    target_audience: [],
    learning_outcomes: [],
    seo_title: null,
    seo_description: null,
    published_at: '2026-01-05T00:00:00Z',
    chapters: [],
  },
]

const COVER_PNG = createSamplePngBuffer(280, 420, [16, 27, 45])
const PREVIEW_PDF = createSamplePdfBuffer([
  'Sample Page 1: Understanding Your Current Era',
  'Sample Page 2: Building Habits That Last',
  'Sample Page 3: Mastering Focus',
])

export async function installMockCatalogApi(page: Page): Promise<void> {
  await page.route('**/api/v1/categories', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(SAMPLE_CATEGORIES),
    })
  })

  await page.route('**/api/v1/products**', async (route) => {
    const reqUrl = new URL(route.request().url())
    const path = reqUrl.pathname

    if (path === '/api/v1/products') {
      const cat = reqUrl.searchParams.get('category')
      const q = (reqUrl.searchParams.get('q') ?? '').trim().toLowerCase()
      const filtered = SAMPLE_BOOKS.filter((book) => {
        if (cat && book.category !== cat) return false
        if (q) {
          const hay =
            `${book.title} ${book.subtitle} ${book.short_description} ${book.category_title}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(filtered),
      })
      return
    }

    const coverMatch = path.match(/^\/api\/v1\/products\/([^/]+)\/cover$/)
    if (coverMatch) {
      await route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: COVER_PNG,
      })
      return
    }

    const previewMatch = path.match(/^\/api\/v1\/products\/([^/]+)\/preview$/)
    if (previewMatch) {
      await route.fulfill({
        status: 200,
        contentType: 'application/pdf',
        body: PREVIEW_PDF,
      })
      return
    }

    const detailMatch = path.match(/^\/api\/v1\/products\/([^/]+)$/)
    if (detailMatch) {
      const slug = decodeURIComponent(detailMatch[1] ?? '')
      const book = SAMPLE_BOOKS.find((b) => b.slug === slug)
      if (!book) {
        await route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Book not found' }),
        })
        return
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(book),
      })
      return
    }

    await route.continue()
  })
}
