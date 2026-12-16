import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { primaryProduct } from '../../config/product'
import { ApiError } from '../../shared/api/http'
import type {
  AdminOrderListResponse,
  AdminUser,
  ReissueDownloadResponse,
} from '../../types/admin'
import * as adminApi from '../admin/api/adminApi'
import { RequireAdmin } from '../admin/auth/RequireAdmin'
import { ToastProvider } from '../admin/components/ToastContext'
import { AdminOrdersPage } from '../admin/orders/AdminOrdersPage'
import { AdminSettingsPage } from '../admin/settings/AdminSettingsPage'
import * as checkoutApi from './api/checkoutApi'
import { CheckoutModal } from './components/CheckoutModal'
import { DownloadPage } from './DownloadPage'
import { ResendDownloadPage } from './ResendDownloadPage'

function renderWithProviders(
  ui: React.ReactNode,
  { initialEntries = ['/'] }: { initialEntries?: string[] } = {},
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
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

describe('Phase 6 Checkout, Download & Admin Orders', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('completes stub guest checkout and shows protected PDF download actions', async () => {
    const user = userEvent.setup()

    vi.spyOn(checkoutApi, 'createCheckoutOrder').mockResolvedValue({
      order_id: 'ord-123',
      gateway_order_id: 'order_stub_123',
      amount_minor: 19900,
      currency: 'INR',
      mode: 'stub',
      key_id: null,
      buyer_name: 'Aarav Mehta',
      buyer_email: 'aarav@example.com',
      product: {
        slug: primaryProduct.slug,
        title: primaryProduct.title,
        subtitle: primaryProduct.subtitle,
        author_name: primaryProduct.authorName ?? 'PrimeEra Editorial',
        format: primaryProduct.format,
        edition: primaryProduct.editionLabel,
        price_minor: 19900,
        currency: 'INR',
        cover_url: null,
      },
    })

    vi.spyOn(checkoutApi, 'simulateStubPayment').mockResolvedValue({
      order_id: 'ord-123',
      status: 'paid',
      amount_minor: 19900,
      currency: 'INR',
      buyer_name: 'Aarav Mehta',
      buyer_email: 'aarav@example.com',
      gateway_order_id: 'order_stub_123',
      gateway_payment_id: 'pay_stub_123',
      product: {
        slug: primaryProduct.slug,
        title: primaryProduct.title,
        subtitle: primaryProduct.subtitle,
        author_name: primaryProduct.authorName ?? 'PrimeEra Editorial',
        format: primaryProduct.format,
        edition: primaryProduct.editionLabel,
        price_minor: 19900,
        currency: 'INR',
        cover_url: null,
      },
      download_token: 'tok-abc-123456789012',
      download_page_url: '/downloads/tok-abc-123456789012',
      download_file_url: '/api/v1/downloads/tok-abc-123456789012/file',
      download_expires_at: '2026-12-19T12:00:00Z',
      max_downloads: 10,
    })

    renderWithProviders(
      <CheckoutModal product={primaryProduct} onClose={() => undefined} />,
    )

    await user.type(screen.getByLabelText(/Full name/i), 'Aarav Mehta')
    await user.type(
      screen.getByLabelText(/Email address/i),
      'aarav@example.com',
    )
    await user.click(screen.getByRole('button', { name: /Continue to Pay/i }))

    await expect(
      screen.findByText(/Local Development Test Gateway/i),
    ).resolves.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: /Simulate Successful Payment/i }),
    )

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Your eBook is ready/i }),
      ).toBeInTheDocument()
    })

    expect(
      screen.getByRole('link', { name: /Download eBook \(PDF\)/i }),
    ).toHaveAttribute('href', '/api/v1/downloads/tok-abc-123456789012/file')
    expect(
      screen.getByRole('link', { name: /Open Dedicated Download Page/i }),
    ).toHaveAttribute('href', '/downloads/tok-abc-123456789012')
  })

  it('renders DownloadPage metadata and expired token recovery state', async () => {
    vi.spyOn(checkoutApi, 'fetchDownloadMetadata').mockResolvedValueOnce({
      order_id: 'ord-123',
      product_slug: 'the-next-era',
      product_title: 'The Next Era',
      product_subtitle: 'A Practical Guide',
      author_name: 'PrimeEra Editorial',
      edition: 'First Digital Edition',
      format: 'PDF',
      buyer_name: 'Aarav Mehta',
      buyer_email: 'aarav@example.com',
      expires_at: '2026-12-19T12:00:00Z',
      downloads_used: 1,
      max_downloads: 10,
      remaining_downloads: 9,
      download_file_url: '/api/v1/downloads/valid-token-value-123456/file',
    })

    renderWithProviders(
      <Routes>
        <Route path="/downloads/:token" element={<DownloadPage />} />
      </Routes>,
      { initialEntries: ['/downloads/valid-token-value-123456'] },
    )

    expect(
      await screen.findByRole('heading', { name: 'The Next Era' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/9 of 10/i)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Download PDF eBook/i }),
    ).toHaveAttribute('href', '/api/v1/downloads/valid-token-value-123456/file')

    vi.spyOn(checkoutApi, 'fetchDownloadMetadata').mockRejectedValueOnce(
      new ApiError(410, 'This download link has expired'),
    )
    renderWithProviders(
      <Routes>
        <Route path="/downloads/:token" element={<DownloadPage />} />
      </Routes>,
      { initialEntries: ['/downloads/expired-token-value-123456'] },
    )

    expect(
      await screen.findByText(/This download link has expired/i),
    ).toBeInTheDocument()
  })

  it('renders AdminOrdersPage and reissues a fresh download link', async () => {
    const user = userEvent.setup()
    const adminUser: AdminUser = {
      id: 'admin-1',
      full_name: 'Owner',
      email: 'owner@primeera.com',
      is_active: true,
      last_login_at: null,
    }
    vi.spyOn(adminApi, 'fetchCurrentAdmin').mockResolvedValue(adminUser)

    const ordersPayload: AdminOrderListResponse = {
      items: [
        {
          id: 'ord-1',
          product_id: 'prod-1',
          product_title: 'The Next Era',
          product_slug: 'the-next-era',
          full_name: 'Aarav Mehta',
          email: 'aarav@example.com',
          amount_minor: 19900,
          currency: 'INR',
          status: 'paid',
          gateway_order_id: 'order_stub_001',
          gateway_payment_id: 'pay_stub_001',
          downloads_used: 1,
          active_token_expires_at: '2026-12-19T12:00:00Z',
          latest_email_status: 'sent',
          latest_email_attempts: 1,
          latest_email_updated_at: '2026-12-16T10:01:00Z',
          created_at: '2026-12-16T10:00:00Z',
          updated_at: '2026-12-16T10:01:00Z',
        },
      ],
      total: 1,
      limit: 50,
      offset: 0,
    }
    vi.spyOn(adminApi, 'fetchAdminOrders').mockResolvedValue(ordersPayload)

    const reissuePayload: ReissueDownloadResponse = {
      order_id: 'ord-1',
      download_token: 'fresh-token-123456789012',
      download_page_url: '/downloads/fresh-token-123456789012',
      download_file_url: '/api/v1/downloads/fresh-token-123456789012/file',
      expires_at: '2026-12-19T12:00:00Z',
      max_downloads: 10,
    }
    const reissueSpy = vi
      .spyOn(adminApi, 'reissueOrderDownload')
      .mockResolvedValue(reissuePayload)
    const resendEmailSpy = vi
      .spyOn(adminApi, 'resendOrderEmail')
      .mockResolvedValue({
        order_id: 'ord-1',
        delivery_id: 'del-1',
        status: 'sent',
        attempts: 1,
        provider_message_id: 'console_abc123',
        expires_at: '2026-12-19T12:00:00Z',
      })

    renderWithProviders(
      <Routes>
        <Route path="/admin" element={<RequireAdmin />}>
          <Route path="orders" element={<AdminOrdersPage />} />
        </Route>
      </Routes>,
      { initialEntries: ['/admin/orders'] },
    )

    expect(await screen.findByText('Aarav Mehta')).toBeInTheDocument()
    expect(screen.getByText('sent')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Resend Email/i }))
    await waitFor(() => {
      expect(resendEmailSpy).toHaveBeenCalledWith('ord-1')
    })

    await user.click(screen.getByRole('button', { name: /Reissue Link/i }))

    await waitFor(() => {
      expect(reissueSpy).toHaveBeenCalledWith('ord-1')
    })
    expect(
      await screen.findByText(/Fresh download link ready/i),
    ).toBeInTheDocument()
  })

  it('renders ResendDownloadPage and shows generic confirmation', async () => {
    const user = userEvent.setup()
    const resendSpy = vi
      .spyOn(checkoutApi, 'resendBuyerDownloadLink')
      .mockResolvedValue({
        message:
          'If a paid order matches that email, a fresh download link has been sent.',
      })

    renderWithProviders(
      <Routes>
        <Route path="/resend-download" element={<ResendDownloadPage />} />
      </Routes>,
      { initialEntries: ['/resend-download'] },
    )

    await user.type(
      screen.getByLabelText(/Email address/i),
      'reader@example.com',
    )
    await user.click(
      screen.getByRole('button', { name: /Send Fresh Download Link/i }),
    )

    await waitFor(() => {
      expect(resendSpy).toHaveBeenCalledWith({ email: 'reader@example.com' })
    })
    expect(
      await screen.findByText(/If a paid order matches that email/i),
    ).toBeInTheDocument()
  })

  it('renders AdminSettingsPage runtime payment gateway and delivery status', async () => {
    vi.spyOn(adminApi, 'fetchCurrentAdmin').mockResolvedValue({
      id: 'admin-1',
      full_name: 'Owner',
      email: 'owner@primeera.com',
      is_active: true,
      last_login_at: null,
    })
    vi.spyOn(adminApi, 'fetchRuntimeSettingsStatus').mockResolvedValue({
      app_env: 'development',
      payment_provider: 'stub',
      razorpay_key_id_masked: null,
      razorpay_webhook_configured: false,
      webhook_path: '/api/v1/webhooks/razorpay',
      email_provider: 'console',
      email_from: 'PrimeEra <noreply@primeera.in>',
      storage_provider: 'local',
      download_token_ttl_hours: 72,
      download_max_attempts: 10,
      serve_frontend: false,
    })

    renderWithProviders(
      <Routes>
        <Route path="/admin" element={<RequireAdmin />}>
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>
      </Routes>,
      { initialEntries: ['/admin/settings'] },
    )

    expect(await screen.findByText('Local Test Stub')).toBeInTheDocument()
    expect(screen.getByText('Local Console Outbox')).toBeInTheDocument()
    expect(screen.getByText('Local Private Storage')).toBeInTheDocument()
  })
})
