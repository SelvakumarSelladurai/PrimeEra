/// <reference lib="dom" />
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { installMockCatalogApi } from './helpers/mockCatalog.ts'

test.beforeEach(async ({ page }) => {
  await installMockCatalogApi(page)
})

async function assertNoSeriousViolations(
  page: import('@playwright/test').Page,
) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()

  const seriousOrCritical = results.violations.filter(
    (violation) =>
      violation.impact === 'serious' || violation.impact === 'critical',
  )

  expect(seriousOrCritical, JSON.stringify(seriousOrCritical, null, 2)).toEqual(
    [],
  )
}

async function revealSettledSections(page: import('@playwright/test').Page) {
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  const height = await page.evaluate(() => document.body.scrollHeight)
  for (let y = 0; y <= height; y += 600) {
    await page.evaluate((pos) => window.scrollTo(0, pos), y)
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  await expect(page.locator('#final-cta-heading')).toBeVisible()
  await expect(
    page.locator('#pricing').getByRole('button', { name: /Buy Now/i }),
  ).toHaveCSS('opacity', '1')
}

test.describe('Automated WCAG 2.2 AA accessibility scans', () => {
  test('main desktop landing page', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/books/the-next-era')
    await revealSettledSections(page)
    await assertNoSeriousViolations(page)
  })

  test('mobile landing page and expanded mobile drawer', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/books/the-next-era')
    await revealSettledSections(page)
    await assertNoSeriousViolations(page)

    await page.locator('button[aria-controls="mobile-navigation"]').click()
    const mobileNav = page.locator('#mobile-navigation')
    await expect(mobileNav).toBeVisible()
    await expect(mobileNav).toHaveCSS('opacity', '1')
    await assertNoSeriousViolations(page)
  })

  test('open BookPreview modal', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/books/the-next-era')
    await page
      .locator('#preview')
      .getByRole('button', { name: /Preview eBook/i })
      .click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveCSS('opacity', '1')
    await expect(dialog.getByRole('status')).toHaveText('Page 1 of 3', {
      timeout: 10000,
    })
    await assertNoSeriousViolations(page)
  })

  test('open PurchaseNoticeModal', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/books/the-next-era')
    await page
      .locator('#overview')
      .getByRole('button', { name: /Buy Now/i })
      .click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveCSS('opacity', '1')
    await assertNoSeriousViolations(page)
  })

  test('expanded FAQ items', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/books/the-next-era')
    await page
      .getByRole('button', { name: /How will I receive my e-book/i })
      .click()
    await expect(page.locator('#faq-panel-delivery')).toHaveCSS('opacity', '1')
    await assertNoSeriousViolations(page)
  })

  test('missing-page 404 screen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/missing')
    await expect(
      page.getByRole('heading', { name: 'Page not found' }),
    ).toBeVisible()
    await assertNoSeriousViolations(page)
  })
})

test('storefront and category results', async ({ page }) => {
  for (const path of ['/', '/category/lifestyle']) {
    await page.goto(path)
    await expect(page.getByRole('searchbox')).toBeVisible()
    await assertNoSeriousViolations(page)
  }
})
