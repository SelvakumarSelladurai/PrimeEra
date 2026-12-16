/// <reference lib="dom" />
import { expect, test } from '@playwright/test'
import { installMockCatalogApi } from './helpers/mockCatalog.ts'

test.beforeEach(async ({ page }) => {
  await installMockCatalogApi(page)
})

for (const width of [320, 1440]) {
  test(
    'home, keyboard recovery, and browser history at ' + width,
    async ({ page, browserName }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/missing')
      await expect(
        page.getByRole('heading', { name: 'Page not found' }),
      ).toBeVisible()
      const tabKey = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
      await page.keyboard.press(tabKey)
      await expect(
        page.getByRole('link', { name: 'PrimeEra home' }),
      ).toBeFocused()
      await page.keyboard.press(tabKey)
      await expect(
        page.getByRole('link', { name: 'Return to PrimeEra' }),
      ).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL('/')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'Your Next Era Begins Here.',
      )

      await page.goBack()
      await expect(page).toHaveURL('/missing')
      await page.goForward()
      await expect(page).toHaveURL('/')

      await expect(page.locator('body')).toHaveCSS(
        'background-color',
        'rgb(248, 247, 244)',
      )
      await page.evaluate(() => document.fonts.ready.then(() => true))
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width)
    },
  )
}

test('search, filter, clear, browse and recover unknown slugs', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('searchbox').fill('HAPPY')
  await expect(page.getByRole('status')).toContainText('1 book')
  await page.getByRole('link', { name: 'Lifestyle', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('No matching')
  await page.getByText('Clear search and filters').click()
  await expect(page.getByRole('status')).toContainText('3 books')
  await page.getByRole('link', { name: 'Lifestyle', exact: true }).click()
  await page.getByRole('link', { name: /Better Lifestyle/ }).click()
  await expect(page).toHaveURL('/books/better-lifestyle')
  await page
    .getByRole('banner')
    .getByRole('button', { name: /Buy Now/ })
    .click()
  await expect(page.getByRole('dialog')).toContainText(
    'Better Lifestyle · ₹299',
  )
  for (const url of ['/books/unknown', '/category/unknown']) {
    await page.goto(url)
    await expect(page.locator('h1')).toHaveText('Page not found')
  }
  for (const [path, heading] of [
    ['/privacy', 'Privacy Policy'],
    ['/terms', 'Terms & Conditions'],
    ['/refund-policy', 'Refund Policy'],
  ] as const) {
    await page.goto(path)
    await expect(page.locator('h1')).toHaveText(heading)
  }
})
test('mobile preview and purchase stay on the selected book', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  for (const path of [
    '/',
    '/books',
    '/category/mental-wellness',
    '/books/happy-mind',
  ]) {
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320)
  }
  await page
    .getByRole('button', { name: /Preview eBook/i })
    .first()
    .click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Happy Mind')
  await expect(dialog.getByRole('status')).toHaveText('Page 1 of 3', {
    timeout: 10000,
  })
  await page.keyboard.press('ArrowRight')
  await expect(dialog.getByRole('status')).toHaveText('Page 2 of 3')
  await page.keyboard.press('Escape')
  await page
    .locator('main')
    .getByRole('button', { name: /Buy Now/ })
    .first()
    .click()
  await expect(dialog).toContainText('Happy Mind · ₹149')
})
