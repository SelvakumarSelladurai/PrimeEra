/// <reference lib="dom" />
import { expect, test } from '@playwright/test'

for (const width of [320, 1440]) {
  test('home and keyboard recovery at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/missing')
    await expect(
      page.getByRole('heading', { name: 'Page not found' }),
    ).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Return home' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Your Next Era Begins Here.',
    )
    await expect(page.locator('body')).toHaveCSS(
      'background-color',
      'rgb(248, 247, 244)',
    )
    await page.evaluate(() => document.fonts.ready.then(() => true))
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width)
  })
}
