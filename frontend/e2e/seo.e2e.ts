/// <reference lib="dom" />
import { expect, test } from '@playwright/test'

test.describe('SEO metadata, robots, and brand assets', () => {
  test('serves expected head metadata, noindex directive, and brand icons', async ({
    page,
    request,
  }) => {
    await page.goto('/')

    await expect(page).toHaveTitle('PrimeEra — Your Next Era Begins Here')

    const metaRobots = page.locator('meta[name="robots"]')
    await expect(metaRobots).toHaveAttribute('content', 'noindex, nofollow')

    const metaDescription = page.locator('meta[name="description"]')
    await expect(metaDescription).toHaveAttribute(
      'content',
      /Discover practical digital books from PrimeEra/i,
    )

    const ogTitle = page.locator('meta[property="og:title"]')
    await expect(ogTitle).toHaveAttribute(
      'content',
      'PrimeEra — Your Next Era Begins Here',
    )

    // Canonical URL and placeholder Product/Book JSON-LD must not be emitted in preview
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
    await expect(
      page.locator('script[type="application/ld+json"]'),
    ).toHaveCount(0)

    // Verify robots.txt disallows indexing and brand assets load
    const robotsRes = await request.get('/robots.txt')
    expect(robotsRes.status()).toBe(200)
    expect(await robotsRes.text()).toContain('Disallow: /')

    for (const assetPath of [
      '/favicon.ico',
      '/favicon.svg',
      '/icons/favicon-16x16.png',
      '/icons/favicon-32x32.png',
      '/icons/apple-touch-icon.png',
      '/icons/icon-192x192.png',
      '/icons/icon-512x512.png',
      '/images/og-primeera.png',
      '/site.webmanifest',
    ]) {
      const assetRes = await request.get(assetPath)
      expect(assetRes.status(), `Expected ${assetPath} to return 200`).toBe(200)
    }
  })
})
