/// <reference lib="dom" />
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { installMockCatalogApi } from './helpers/mockCatalog.ts'
import { createSamplePdfBuffer } from './helpers/sampleFiles.ts'

const SAMPLE_PAID_PDF = createSamplePdfBuffer(['Paid Page 1'])

test('guest checkout stub flow, download page, and accessibility', async ({
  page,
}) => {
  await installMockCatalogApi(page)

  let remaining = 10
  await page.route('**/api/v1/checkout/orders', async (route) => {
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        order_id: 'ord-e2e-1',
        gateway_order_id: 'order_stub_e2e_1',
        amount_minor: 14900,
        currency: 'INR',
        mode: 'stub',
        key_id: null,
        buyer_name: 'Reader E2E',
        buyer_email: 'reader@primeera.com',
        product: {
          slug: 'happy-mind',
          title: 'Happy Mind',
          subtitle: 'Calm mindsets for noisy days',
          author_name: 'PrimeEra Editorial',
          format: 'PDF',
          edition: 'First Digital Edition',
          price_minor: 14900,
          currency: 'INR',
          cover_url: '/api/v1/products/happy-mind/cover?v=1',
        },
      }),
    })
  })

  await page.route('**/api/v1/checkout/orders/*/simulate', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        order_id: 'ord-e2e-1',
        status: 'paid',
        amount_minor: 14900,
        currency: 'INR',
        buyer_name: 'Reader E2E',
        buyer_email: 'reader@primeera.com',
        gateway_order_id: 'order_stub_e2e_1',
        gateway_payment_id: 'pay_stub_e2e_1',
        product: {
          slug: 'happy-mind',
          title: 'Happy Mind',
          subtitle: 'Calm mindsets for noisy days',
          author_name: 'PrimeEra Editorial',
          format: 'PDF',
          edition: 'First Digital Edition',
          price_minor: 14900,
          currency: 'INR',
          cover_url: '/api/v1/products/happy-mind/cover?v=1',
        },
        download_token: 'e2e-download-token-123456',
        download_page_url: '/downloads/e2e-download-token-123456',
        download_file_url: '/api/v1/downloads/e2e-download-token-123456/file',
        download_expires_at: '2026-12-19T12:00:00Z',
        max_downloads: 10,
      }),
    })
  })

  await page.route(
    '**/api/v1/downloads/e2e-download-token-123456',
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          order_id: 'ord-e2e-1',
          product_slug: 'happy-mind',
          product_title: 'Happy Mind',
          product_subtitle: 'Calm mindsets for noisy days',
          author_name: 'PrimeEra Editorial',
          edition: 'First Digital Edition',
          format: 'PDF',
          buyer_name: 'Reader E2E',
          buyer_email: 'reader@primeera.com',
          expires_at: '2026-12-19T12:00:00Z',
          downloads_used: 10 - remaining,
          max_downloads: 10,
          remaining_downloads: remaining,
          download_file_url: '/api/v1/downloads/e2e-download-token-123456/file',
        }),
      })
    },
  )

  await page.route(
    '**/api/v1/downloads/e2e-download-token-123456/file',
    async (route) => {
      remaining = Math.max(0, remaining - 1)
      await route.fulfill({
        status: 200,
        contentType: 'application/pdf',
        headers: {
          'Content-Disposition': 'attachment; filename="happy-mind.pdf"',
        },
        body: SAMPLE_PAID_PDF,
      })
    },
  )

  await page.goto('/books/happy-mind')
  await page
    .locator('#overview')
    .getByRole('button', { name: /Buy Now/i })
    .click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByLabel(/Full name/i).fill('Reader E2E')
  await dialog.getByLabel(/Email address/i).fill('reader@primeera.com')
  await dialog.getByRole('button', { name: /Continue to Pay/i }).click()

  await expect(
    dialog.getByRole('button', { name: /Simulate Successful Payment/i }),
  ).toBeVisible()
  await dialog
    .getByRole('button', { name: /Simulate Successful Payment/i })
    .click()

  await expect(
    dialog.getByRole('heading', { name: /Your eBook is ready/i }),
  ).toBeVisible()

  await dialog
    .getByRole('link', { name: /Open Dedicated Download Page/i })
    .click()
  await expect(page).toHaveURL('/downloads/e2e-download-token-123456')
  await expect(page.getByText('Verified Purchase')).toBeVisible()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Happy Mind' }),
  ).toBeVisible()
  await expect(page.getByText('10 of 10')).toBeVisible()

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(
    results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    ),
  ).toEqual([])

  await page.route('**/api/v1/checkout/resend-download', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        message:
          'If a paid order matches that email, a fresh download link has been sent.',
      }),
    })
  })
  await page.goto('/resend-download')
  await page.getByLabel(/Email address/i).fill('reader@primeera.com')
  await page.getByRole('button', { name: /Send Fresh Download Link/i }).click()
  await expect(
    page.getByText(/If a paid order matches that email/i),
  ).toBeVisible()

  const resendA11y = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(
    resendA11y.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    ),
  ).toEqual([])
})
