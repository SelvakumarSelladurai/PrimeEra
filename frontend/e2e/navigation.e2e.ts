/// <reference lib="dom" />
import { expect, test } from '@playwright/test'
import { installMockCatalogApi } from './helpers/mockCatalog.ts'

test.beforeEach(async ({ page }) => {
  await installMockCatalogApi(page)
})

test.describe('Landing page navigation, modals, and sticky mobile CTA', () => {
  test('renders all sections, hides empty testimonials, loads assets cleanly, and reports zero console errors', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    const pageErrors: string[] = []
    const failedResponses: string[] = []

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })
    page.on('pageerror', (err) => {
      pageErrors.push(err.message)
    })
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('/missing')) {
        failedResponses.push(`${res.status()} ${res.url()}`)
      }
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/books/the-next-era')

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'The Next Era',
    )
    await expect(page.getByText('₹199').first()).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Is This Book for You?' }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Ready to Begin Your Next Era?' }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Notes from readers.' }),
    ).toHaveCount(0)

    const currentYear = String(new Date().getFullYear())
    await expect(page.locator('footer')).toContainText(
      `© ${currentYear} PrimeEra`,
    )

    // Verify no duplicate IDs in DOM
    const duplicateIds = await page.evaluate(() => {
      const counts = new Map<string, number>()
      for (const el of document.querySelectorAll('[id]')) {
        counts.set(el.id, (counts.get(el.id) ?? 0) + 1)
      }
      return Array.from(counts.entries()).filter(([, count]) => count > 1)
    })
    expect(duplicateIds).toEqual([])

    expect(consoleErrors).toEqual([])
    expect(pageErrors).toEqual([])
    expect(failedResponses).toEqual([])
  })

  test('skip link and desktop navigation links work cleanly', async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/books/the-next-era')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'The Next Era',
    )

    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
    const skipLink = page.getByRole('link', { name: 'Skip to main content' })
    await expect(skipLink).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#main-content')).toBeFocused()

    await page
      .getByRole('navigation', { name: 'Primary navigation' })
      .getByRole('link', { name: 'FAQ' })
      .click()
    await expect(page.locator('#faq')).toBeInViewport()
  })

  test('purchase notice modal traps focus, makes background inert, and restores focus', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/books/the-next-era')

    const heroBuyButton = page
      .locator('#overview')
      .getByRole('button', { name: /Buy Now/i })
    await heroBuyButton.focus()
    await page.keyboard.press('Enter')

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText(
      'Purchasing is unavailable in this preview',
    )
    await expect(page.locator('#app-shell')).toHaveAttribute('inert', '')

    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(page.locator('#app-shell')).not.toHaveAttribute('inert', '')
    await expect(heroBuyButton).toBeFocused()
  })

  test('interactive book preview supports buttons, arrow keys, and Escape close', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/books/the-next-era')

    const previewButton = page
      .locator('#preview')
      .getByRole('button', { name: /Preview eBook/i })
    await previewButton.focus()
    await page.keyboard.press('Enter')

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('status')).toHaveText('Page 1 of 3', {
      timeout: 10000,
    })

    await dialog.getByRole('button', { name: 'Next' }).click()
    await expect(dialog.getByRole('status')).toHaveText('Page 2 of 3')

    await page.keyboard.press('ArrowRight')
    await expect(dialog.getByRole('status')).toHaveText('Page 3 of 3')

    await dialog.getByRole('button', { name: 'Previous' }).click()
    await expect(dialog.getByRole('status')).toHaveText('Page 2 of 3')

    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(previewButton).toBeFocused()
  })

  test('FAQ accordion toggles aria-expanded cleanly', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/books/the-next-era')

    const trigger = page.getByRole('button', {
      name: /How will I receive my e-book/i,
    })
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await trigger.click()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await trigger.click()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  test('mobile drawer opens, hides sticky bar, and closes with focus restoration', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/books/the-next-era')

    const toggle = page.locator('button[aria-controls="mobile-navigation"]')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.focus()
    await page.keyboard.press('Enter')

    const mobileNav = page.locator('#mobile-navigation')
    await expect(mobileNav).toBeVisible()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await page.keyboard.press('Escape')
    await expect(mobileNav).toHaveCount(0)
    await expect(toggle).toBeFocused()
  })

  test('sticky mobile purchase CTA tracks scroll lifecycle and hides on desktop', async ({
    page,
  }) => {
    // Hidden on desktop regardless of scroll
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/books/the-next-era')
    await page.locator('#whats-inside').scrollIntoViewIfNeeded()
    await expect(
      page.getByRole('complementary', { name: 'Quick purchase bar' }),
    ).toHaveCount(0)

    // Mobile lifecycle
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate(() => window.scrollTo(0, 0))
    const stickyBar = page.getByRole('complementary', {
      name: 'Quick purchase bar',
    })
    await expect(stickyBar).toHaveCount(0)

    // Scroll past hero into chapters -> appears
    await page.locator('#whats-inside').scrollIntoViewIfNeeded()
    await expect(stickyBar).toBeVisible()
    await expect(stickyBar).toContainText('The Next Era')
    await expect(stickyBar).toContainText('₹199')

    // Scroll to pricing Buy Now button -> hides
    await page
      .locator('#pricing')
      .getByRole('button', { name: /Buy Now/i })
      .scrollIntoViewIfNeeded()
    await expect(stickyBar).toHaveCount(0)

    // Scroll back to chapters and open purchase modal from sticky bar -> hides while modal open
    await page.locator('#whats-inside').scrollIntoViewIfNeeded()
    await expect(stickyBar).toBeVisible()
    await stickyBar.getByRole('button', { name: /Buy Now/i }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(stickyBar).toHaveCount(0)
  })

  test('respects prefers-reduced-motion media feature', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto('/books/the-next-era')

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const scrollBehavior = await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    )
    expect(scrollBehavior).toBe('auto')
  })
})
