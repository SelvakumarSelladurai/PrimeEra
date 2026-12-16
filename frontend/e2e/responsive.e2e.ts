/// <reference lib="dom" />
import { expect, test } from '@playwright/test'
import { installMockCatalogApi } from './helpers/mockCatalog.ts'

test.beforeEach(async ({ page }) => {
  await installMockCatalogApi(page)
})

const REQUIRED_VIEWPORTS = [
  { label: 'Small mobile', width: 320, height: 568 },
  { label: 'Mobile', width: 360, height: 800 },
  { label: 'iPhone', width: 375, height: 812 },
  { label: 'Modern iPhone', width: 390, height: 844 },
  { label: 'Large mobile', width: 430, height: 932 },
  { label: 'Mobile landscape', width: 844, height: 390 },
  { label: 'Small tablet', width: 600, height: 960 },
  { label: 'Tablet portrait', width: 768, height: 1024 },
  { label: 'Tablet landscape', width: 1024, height: 768 },
  { label: 'Small laptop', width: 1280, height: 720 },
  { label: 'Laptop', width: 1366, height: 768 },
  { label: 'Desktop', width: 1440, height: 900 },
  { label: 'Full HD', width: 1920, height: 1080 },
]

test.describe('Responsive layout audit across required viewports', () => {
  for (const vp of REQUIRED_VIEWPORTS) {
    test(`no horizontal overflow or clipped header at ${vp.label} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto('/books/the-next-era')
      await expect(page.locator('h1')).toBeVisible()
      await page.evaluate(() => document.fonts.ready)

      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        h1Box: document.querySelector('h1')?.getBoundingClientRect(),
      }))

      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth)
      expect(metrics.h1Box?.width ?? 0).toBeGreaterThan(0)
      expect(metrics.h1Box?.right ?? 0).toBeLessThanOrEqual(vp.width)
    })
  }

  test('supports 200% browser text zoom without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto('/books/the-next-era')
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    )
    expect(scrollWidth).toBeLessThanOrEqual(1280)
  })
})
