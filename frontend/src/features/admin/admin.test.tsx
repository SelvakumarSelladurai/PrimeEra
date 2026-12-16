import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../shared/api/http'
import type {
  AdminCategory,
  AdminProductDetail,
  AdminProductListResponse,
  AdminUser,
} from '../../types/admin'
import { AdminLoginPage } from './auth/AdminLoginPage'
import { RequireAdmin } from './auth/RequireAdmin'
import { AdminCategoriesPage } from './categories/AdminCategoriesPage'
import { ToastProvider } from './components/ToastContext'
import { AdminLayout } from './layouts/AdminLayout'
import { AdminProductEditorPage } from './products/AdminProductEditorPage'
import { AdminProductsPage } from './products/AdminProductsPage'
import * as adminApi from './api/adminApi'

const SAMPLE_ADMIN: AdminUser = {
  id: 'admin-1',
  full_name: 'PrimeEra Owner',
  email: 'owner@primeera.com',
  is_active: true,
  last_login_at: null,
}

const SAMPLE_CATEGORY: AdminCategory = {
  id: 'cat-1',
  title: 'Mental Wellness',
  slug: 'mental-wellness',
  description: 'Guides for calm clarity.',
  display_order: 1,
  is_active: true,
  product_count: 1,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

const SAMPLE_PRODUCT: AdminProductDetail = {
  id: 'prod-1',
  title: 'Happy Mind',
  slug: 'happy-mind',
  subtitle: 'Calm clarity',
  short_description: 'Short overview',
  description: 'Detailed guide description',
  category_id: 'cat-1',
  category_title: 'Mental Wellness',
  category_slug: 'mental-wellness',
  category_is_active: true,
  author_name: 'PrimeEra Editorial',
  language: 'English',
  edition: 'Digital Edition',
  format: 'PDF',
  page_count: null,
  price_minor: 19900,
  currency: 'INR',
  status: 'draft',
  featured: false,
  display_order: 0,
  cover_color: '#101B2D',
  cover_url: null,
  preview_pdf_url: null,
  has_cover: false,
  has_paid_pdf: false,
  has_preview_pdf: false,
  chapter_count: 0,
  cover_file: null,
  paid_pdf_file: null,
  preview_pdf_file: null,
  chapters: [],
  inclusions: ['Complete PDF eBook'],
  target_audience: [],
  learning_outcomes: [],
  seo_title: null,
  seo_description: null,
  missing_requirements: [
    'Cover image must be uploaded',
    'Complete paid PDF must be uploaded',
  ],
  can_publish: false,
  published_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

function renderAdminTree(
  ui: React.ReactNode,
  { initialEntries = ['/'] }: { initialEntries?: string[] } = {},
) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <LazyMotion features={domAnimation}>
          <MotionConfig reducedMotion="user">
            <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
          </MotionConfig>
        </LazyMotion>
      </ToastProvider>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Admin interface', () => {
  it('validates login fields, surfaces invalid credential errors cleanly, and redirects after sign in', async () => {
    const user = userEvent.setup()
    vi.spyOn(adminApi, 'fetchCurrentAdmin').mockRejectedValue(
      new ApiError(401, 'Not authenticated'),
    )
    const loginSpy = vi
      .spyOn(adminApi, 'loginAdmin')
      .mockRejectedValueOnce(new ApiError(401, 'Invalid email or password'))
      .mockResolvedValueOnce(SAMPLE_ADMIN)

    renderAdminTree(
      <Routes>
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<h1>Dashboard Home</h1>} />
      </Routes>,
      { initialEntries: ['/admin/login'] },
    )

    await user.click(screen.getByRole('button', { name: 'Sign In' }))
    expect(
      await screen.findByText('Enter a valid email address'),
    ).toBeInTheDocument()

    await user.type(
      screen.getByLabelText('Email address'),
      'owner@primeera.com',
    )
    await user.type(screen.getByLabelText('Password'), 'wrongpass12345')
    await user.click(screen.getByRole('button', { name: 'Sign In' }))

    expect(
      await screen.findByText('Invalid email or password'),
    ).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Password'))
    await user.type(screen.getByLabelText('Password'), 'RightPassword123!')
    await user.click(screen.getByRole('button', { name: 'Sign In' }))

    await waitFor(
      () => {
        expect(
          screen.getByRole('heading', { name: 'Dashboard Home' }),
        ).toBeInTheDocument()
      },
      { timeout: 5000 },
    )
    expect(loginSpy).toHaveBeenCalledTimes(2)
  })

  it('protects admin routes when unauthenticated', async () => {
    vi.spyOn(adminApi, 'fetchCurrentAdmin').mockRejectedValue(
      new ApiError(401, 'Unauthorized'),
    )

    renderAdminTree(
      <Routes>
        <Route path="/admin/login" element={<h1>Admin Sign In Gate</h1>} />
        <Route path="/admin" element={<RequireAdmin />}>
          <Route index element={<h1>Protected Dashboard</h1>} />
        </Route>
      </Routes>,
      { initialEntries: ['/admin'] },
    )

    expect(
      await screen.findByRole('heading', { name: 'Admin Sign In Gate' }),
    ).toBeInTheDocument()
  })

  it('converts rupee price preview accurately, validates invalid prices, and manages dynamic chapters', async () => {
    const user = userEvent.setup()
    vi.spyOn(adminApi, 'fetchCurrentAdmin').mockResolvedValue(SAMPLE_ADMIN)
    vi.spyOn(adminApi, 'fetchAdminCategories').mockResolvedValue([
      SAMPLE_CATEGORY,
    ])
    vi.spyOn(adminApi, 'fetchAdminProduct').mockResolvedValue(SAMPLE_PRODUCT)
    const createSpy = vi
      .spyOn(adminApi, 'createAdminProduct')
      .mockResolvedValue({ ...SAMPLE_PRODUCT, id: 'created-id' })

    renderAdminTree(
      <Routes>
        <Route path="/admin" element={<RequireAdmin />}>
          <Route path="products/new" element={<AdminProductEditorPage />} />
          <Route
            path="products/:id/edit"
            element={<h1>Editing Created Book</h1>}
          />
        </Route>
      </Routes>,
      { initialEntries: ['/admin/products/new'] },
    )

    await user.type(
      await screen.findByLabelText('Book Title *'),
      'Power of Focus',
    )
    expect(screen.getByLabelText('URL Slug *')).toHaveValue('power-of-focus')

    const priceInput = screen.getByLabelText('Selling Price (INR) *')
    await user.clear(priceInput)
    await user.type(priceInput, '199.50')
    expect(screen.getByText('19,950 paise stored')).toBeInTheDocument()

    await user.clear(priceInput)
    await user.type(priceInput, '0')
    await user.click(screen.getByRole('button', { name: 'Save Draft' }))
    expect(
      await screen.findByText(
        'Enter a valid rupee price greater than zero (up to 2 decimals).',
      ),
    ).toBeInTheDocument()

    await user.clear(priceInput)
    await user.type(priceInput, '249')

    await user.click(screen.getByRole('button', { name: 'Add Chapter' }))
    await user.type(screen.getByLabelText('Chapter Title *'), 'Deep Work Loop')
    await user.type(
      screen.getByLabelText('Chapter Description *'),
      'Eliminate fragmented context switching.',
    )
    await user.type(
      screen.getByLabelText('Key Learning Outcome *'),
      'Protect a 90-minute focus block daily.',
    )

    await user.click(screen.getByRole('button', { name: 'Save Draft' }))

    await waitFor(
      () => {
        expect(createSpy).toHaveBeenCalledTimes(1)
      },
      { timeout: 5000 },
    )
    expect(createSpy.mock.calls[0]?.[0].price_minor).toBe(24900)
    expect(createSpy.mock.calls[0]?.[0].chapters).toHaveLength(1)
  })

  it('renders product management empty state cleanly and supports category creation', async () => {
    const user = userEvent.setup()
    vi.spyOn(adminApi, 'fetchCurrentAdmin').mockResolvedValue(SAMPLE_ADMIN)
    vi.spyOn(adminApi, 'fetchAdminCategories').mockResolvedValue([
      SAMPLE_CATEGORY,
    ])
    const emptyList: AdminProductListResponse = {
      items: [],
      total: 0,
      limit: 10,
      offset: 0,
    }
    vi.spyOn(adminApi, 'fetchAdminProducts').mockResolvedValue(emptyList)
    const createCategorySpy = vi
      .spyOn(adminApi, 'createAdminCategory')
      .mockResolvedValue({
        ...SAMPLE_CATEGORY,
        id: 'cat-2',
        title: 'Finance',
        slug: 'finance',
      })

    renderAdminTree(
      <Routes>
        <Route path="/admin" element={<RequireAdmin />}>
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
        </Route>
      </Routes>,
      { initialEntries: ['/admin/products'] },
    )

    expect(await screen.findByText('No matching eBooks')).toBeInTheDocument()

    // Navigate via sidebar inside AdminLayout mock-free real AdminCategoriesPage
    await user.click(screen.getByRole('link', { name: 'Categories' }))
    expect(await screen.findByText('Mental Wellness')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add Category' }))
    await user.type(screen.getByLabelText('Title'), 'Finance')
    await user.click(screen.getByRole('button', { name: 'Create Category' }))

    await waitFor(
      () => {
        expect(createCategorySpy).toHaveBeenCalledTimes(1)
      },
      { timeout: 5000 },
    )
    expect(createCategorySpy.mock.calls[0]?.[0].title).toBe('Finance')
  })

  it('displays publication readiness checklist on existing draft', async () => {
    vi.spyOn(adminApi, 'fetchCurrentAdmin').mockResolvedValue(SAMPLE_ADMIN)
    vi.spyOn(adminApi, 'fetchAdminCategories').mockResolvedValue([
      SAMPLE_CATEGORY,
    ])
    vi.spyOn(adminApi, 'fetchAdminProduct').mockResolvedValue(SAMPLE_PRODUCT)

    renderAdminTree(
      <Routes>
        <Route path="/admin" element={<RequireAdmin />}>
          <Route
            path="products/:id/edit"
            element={<AdminProductEditorPage />}
          />
        </Route>
      </Routes>,
      { initialEntries: ['/admin/products/prod-1/edit'] },
    )

    expect(
      await screen.findByText('Publishing Requirements'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Private complete paid PDF uploaded'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Publish eBook' })).toBeDisabled()
    expect(AdminLayout).toBeDefined()
  })
})
