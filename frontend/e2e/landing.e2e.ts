/// <reference lib="dom" />
import { expect, test } from '@playwright/test'

const VIEWPORT_WIDTHS = [320, 375, 390, 768, 1024, 1440, 1920]

test.describe('PrimeEra Phase 2 landing page', () => {
  test('renders all required sections, hides empty testimonials, and has zero console errors', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    const pageErrors: string[] = []

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })
    page.on('pageerror', (err) => {
      pageErrors.push(err.message)
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Your Next Era Begins Here.',
    )
    await expect(page.getByText('₹199').first()).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Is This Book for You?' }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Ready to Begin Your Next Era?' }),
    ).toBeVisible()

    // Empty testimonials section must stay hidden
    await expect(
      page.getByRole('heading', { name: 'Notes from readers.' }),
    ).toHaveCount(0)

    // Dynamic copyright year in footer
    const currentYear = String(new Date().getFullYear())
    await expect(page.locator('footer')).toContainText(
      `© ${currentYear} PrimeEra`,
    )

    expect(consoleErrors).toEqual([])
    expect(pageErrors).toEqual([])
  })

  test('purchase button opens preview-unavailable modal and restores focus on Escape', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    const heroBuyButton = page
      .locator('#overview')
      .getByRole('button', { name: /Buy Now/i })
    await heroBuyButton.focus()
    await heroBuyButton.click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText(
      'Purchasing is unavailable in this preview',
    )

    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(heroBuyButton).toBeFocused()
  })

  test('interactive book preview modal supports page navigation, keyboard arrows, and Escape close', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    const previewButton = page
      .locator('#preview')
      .getByRole('button', { name: /Preview eBook/i })
    await previewButton.click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('Page 1 of 5')
    await expect(dialog).toContainText('Placeholder Preview Material')

    await dialog.getByRole('button', { name: 'Next' }).click()
    await expect(dialog).toContainText('Page 2 of 5')
    await expect(dialog).toContainText('Table of Contents')

    await page.keyboard.press('ArrowRight')
    await expect(dialog).toContainText('Page 3 of 5')
    await expect(dialog).toContainText('01. Understanding Your Current Era')

    await dialog.getByRole('button', { name: 'Previous' }).click()
    await expect(dialog).toContainText('Page 2 of 5')

    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(previewButton).toBeFocused()
  })

  test('FAQ accordion toggles aria-expanded cleanly', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    const secondTrigger = page.getByRole('button', {
      name: /How will I receive my e-book/i,
    })
    await expect(secondTrigger).toHaveAttribute('aria-expanded', 'false')
    await secondTrigger.click()
    await expect(secondTrigger).toHaveAttribute('aria-expanded', 'true')
    await secondTrigger.click()
    await expect(secondTrigger).toHaveAttribute('aria-expanded', 'false')
  })

  test('mobile navigation drawer opens, closes on Escape, and restores focus', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    const toggle = page.locator('button[aria-controls="mobile-navigation"]')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(toggle).toHaveAttribute('aria-label', 'Open navigation menu')
    await toggle.click()

    const mobileNav = page.locator('#mobile-navigation')
    await expect(mobileNav).toBeVisible()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(toggle).toHaveAttribute('aria-label', 'Close navigation menu')

    await page.keyboard.press('Escape')
    await expect(mobileNav).toHaveCount(0)
    await expect(toggle).toBeFocused()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  for (const width of VIEWPORT_WIDTHS) {
    test(`no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.goto('/')
      await page.evaluate(() => document.fonts.ready.then(() => true))

      const scrollWidth = await page.evaluate(
        () => document.documentElement.scrollWidth,
      )
      expect(scrollWidth).toBeLessThanOrEqual(width)
    })
  }
})
