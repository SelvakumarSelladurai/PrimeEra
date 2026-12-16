/// <reference lib="dom" />
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import {
  createSamplePdfBuffer,
  createSamplePngBuffer,
} from './helpers/sampleFiles.ts'

const E2E_DIR = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(E2E_DIR, '..', '..')

function runBackendPython(code: string, args: readonly string[] = []): string {
  return execFileSync(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      'api',
      '/opt/primeera/bin/python',
      '-c',
      code,
      ...args,
    ],
    { cwd: REPO_ROOT, encoding: 'utf8' },
  )
}

function seedTestAdmin(email: string, name: string, password: string): void {
  execFileSync(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      'api',
      '/opt/primeera/bin/python',
      '-m',
      'app.cli',
      'create-admin',
      '--email',
      email,
      '--name',
      name,
      '--password',
      password,
    ],
    { cwd: REPO_ROOT, encoding: 'utf8' },
  )
}

function cleanupTestFixtures(
  email: string,
  categorySlug: string,
  bookSlug: string,
): void {
  const py = `
import sys
from sqlalchemy import delete, select
from app.core.config import get_settings
from app.database import SessionLocal
from app.models import AdminAuditLog, AdminSession, AdminUser, Category, Chapter, Product, ProductFile
from app.storage.service import get_storage_provider

email, cat_slug, book_slug = sys.argv[1], sys.argv[2], sys.argv[3]
settings = get_settings()
storage = get_storage_provider(settings)

with SessionLocal() as db:
    prod = db.scalar(select(Product).where(Product.slug == book_slug))
    if prod:
        files = db.scalars(select(ProductFile).where(ProductFile.product_id == prod.id)).all()
        for f in files:
            try:
                storage.delete_object(f.object_key)
            except Exception:
                pass
        db.execute(delete(ProductFile).where(ProductFile.product_id == prod.id))
        db.execute(delete(Chapter).where(Chapter.product_id == prod.id))
        db.execute(delete(Product).where(Product.id == prod.id))

    db.execute(delete(Category).where(Category.slug == cat_slug))

    user = db.scalar(select(AdminUser).where(AdminUser.email == email))
    if user:
        db.execute(delete(AdminSession).where(AdminSession.admin_user_id == user.id))
        db.execute(delete(AdminAuditLog).where(AdminAuditLog.admin_user_id == user.id))
        db.execute(delete(AdminUser).where(AdminUser.id == user.id))

    db.commit()
`
  runBackendPython(py, [email, categorySlug, bookSlug])
}

async function assertAdminA11y(page: import('@playwright/test').Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  const bad = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  )
  expect(bad, JSON.stringify(bad, null, 2)).toEqual([])
}

test.describe('Phase 5 real-backend owner publishing workflow', () => {
  test.describe.configure({ mode: 'serial' })

  test('owner creates category, uploads draft files, previews, publishes, edits price, unpublishes, and logs out', async ({
    page,
    request,
    browserName,
  }) => {
    // Run the full end-to-end backend mutation lifecycle on Chromium to keep suite fast and deterministic
    test.skip(
      browserName !== 'chromium',
      'Full real-backend owner lifecycle executes once on Chromium',
    )
    test.setTimeout(90_000)

    const suffix = `${Date.now()}`
    const adminEmail = `e2e-owner-${suffix}@primeera.com`
    const adminPassword = `OwnerE2E-${suffix}!`
    const categoryTitle = `Focus Craft ${suffix}`
    const categorySlug = `focus-craft-${suffix}`
    const bookTitle = `Intentional Era ${suffix}`
    const bookSlug = `intentional-era-${suffix}`

    const consoleErrors: string[] = []
    const pageErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text()
        // Expected 401 from unauthenticated /admin/auth/me guard probes
        if (!text.includes('status of 401 (Unauthorized)')) {
          consoleErrors.push(text)
        }
      }
    })
    page.on('pageerror', (err) => pageErrors.push(err.message))

    seedTestAdmin(adminEmail, 'E2E Owner', adminPassword)

    try {
      // 1-2. Log into /admin/login (unauthenticated /admin redirects here)
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto('/admin')
      await expect(page).toHaveURL('/admin/login')
      await expect(
        page.getByRole('heading', { name: 'Administrator Sign In' }),
      ).toBeVisible()
      await assertAdminA11y(page)

      await page.getByLabel('Email address', { exact: true }).fill(adminEmail)
      await page.getByLabel('Password', { exact: true }).fill(adminPassword)
      await page.getByRole('button', { name: 'Sign In' }).click()

      await expect(page).toHaveURL('/admin', { timeout: 15000 })
      await expect(
        page.getByRole('heading', { level: 1, name: 'Dashboard' }),
      ).toBeVisible()
      await assertAdminA11y(page)

      // 3. Create a category
      await page
        .getByRole('navigation', { name: 'Admin navigation' })
        .getByRole('link', { name: 'Categories' })
        .click()
      await expect(page).toHaveURL('/admin/categories')

      await page.getByRole('button', { name: 'Add Category' }).click()
      await page.getByLabel('Title').fill(categoryTitle)
      await page.getByLabel('URL Slug').fill(categorySlug)
      await page
        .getByLabel('Description')
        .fill('Practical frameworks for intentional living.')
      await page.getByRole('button', { name: 'Create Category' }).click()
      await expect(
        page.locator('#main-content').getByText(categoryTitle).first(),
      ).toBeVisible()

      // 4. Create a draft eBook with selling price ₹199 and chapters
      await page
        .getByRole('navigation', { name: 'Admin navigation' })
        .getByRole('link', { name: 'eBooks' })
        .click()
      await expect(page).toHaveURL('/admin/products')
      await page.getByRole('link', { name: 'New eBook' }).click()
      await expect(page).toHaveURL('/admin/products/new')

      await page.getByLabel('Book Title *').fill(bookTitle)
      await expect(page.getByLabel('URL Slug *')).toHaveValue(bookSlug)
      await page.getByLabel('Category *').selectOption({ label: categoryTitle })
      await page
        .getByLabel('Subtitle')
        .fill('A practical handbook for deeper focus')
      await page
        .getByLabel('Short Description')
        .fill('Build better habits cleanly.')
      await page
        .getByLabel('Full Description *')
        .fill('Complete digital manual covering focus and daily routines.')
      await page.getByLabel('Selling Price (INR) *').fill('199')
      await expect(page.getByText('19,900 paise stored')).toBeVisible()

      await page.getByRole('button', { name: 'Add Chapter' }).click()
      await page.getByLabel('Chapter Title *').fill('Auditing Your Habits')
      await page
        .getByLabel('Chapter Description *')
        .fill('See where attention goes.')
      await page
        .getByLabel('Key Learning Outcome *')
        .fill('Identify your highest-leverage daily cue.')

      // 10. Save draft (redirects to /admin/products/:id/edit)
      await page.getByRole('button', { name: 'Save Draft' }).click()
      await expect(page).toHaveURL(/\/admin\/products\/[^/]+\/edit$/)
      await assertAdminA11y(page)

      // 5-7. Upload genuine cover PNG, private paid PDF, and separate preview PDF
      const fileInputs = page.locator('input[type="file"]')
      await fileInputs.nth(0).setInputFiles({
        name: 'cover.png',
        mimeType: 'image/png',
        buffer: createSamplePngBuffer(400, 600, [16, 27, 45]),
      })
      await expect(page.getByText('cover.png')).toBeVisible({ timeout: 15000 })

      await fileInputs.nth(1).setInputFiles({
        name: 'paid-complete.pdf',
        mimeType: 'application/pdf',
        buffer: createSamplePdfBuffer([
          'Paid Complete Edition Page 1',
          'Paid Complete Edition Page 2',
        ]),
      })
      await expect(page.getByText('paid-complete.pdf')).toBeVisible({
        timeout: 15000,
      })

      await fileInputs.nth(2).setInputFiles({
        name: 'free-preview.pdf',
        mimeType: 'application/pdf',
        buffer: createSamplePdfBuffer([
          'Free Preview Page 1',
          'Free Preview Page 2',
        ]),
      })
      await expect(page.getByText('free-preview.pdf')).toBeVisible({
        timeout: 15000,
      })

      // 11. Verify draft is absent from public storefront API & page
      const draftPublicRes = await request.get(`/api/v1/products/${bookSlug}`)
      expect(draftPublicRes.status()).toBe(404)

      // 12. Preview draft as authenticated administrator
      await page.getByRole('link', { name: 'Draft Preview' }).click()
      await expect(page).toHaveURL(/\/admin\/products\/[^/]+\/preview$/)
      await expect(page.getByText(/Administrator Draft Preview/i)).toBeVisible()
      await expect(
        page.getByRole('heading', { level: 1, name: bookTitle }),
      ).toBeVisible()
      await page.getByRole('link', { name: /Return to Editor/i }).click()
      await expect(page).toHaveURL(/\/admin\/products\/[^/]+\/edit$/)

      // 13. Publish eBook
      const publishBtn = page.getByRole('button', { name: 'Publish eBook' })
      await expect(publishBtn).toBeEnabled()
      await publishBtn.click()
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Publish eBook' })
        .click()
      await expect(
        page
          .locator('#main-content')
          .getByText('Published', { exact: true })
          .first(),
      ).toBeVisible({
        timeout: 10000,
      })

      // 14-18. Verify storefront listing, live page price & chapters, preview PDF reader, and private paid PDF protection
      await page.goto('/books')
      await expect(page.getByRole('heading', { name: bookTitle })).toBeVisible()
      await page.getByRole('link', { name: new RegExp(bookTitle) }).click()
      await expect(page).toHaveURL(`/books/${bookSlug}`)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        bookTitle,
      )
      await expect(page.getByText('₹199').first()).toBeVisible()
      await expect(page.getByText('Auditing Your Habits')).toBeVisible()

      await page
        .locator('#preview')
        .getByRole('button', { name: /Preview eBook/i })
        .click()
      const previewDialog = page.getByRole('dialog')
      await expect(previewDialog.getByRole('status')).toHaveText(
        'Page 1 of 2',
        {
          timeout: 15000,
        },
      )
      await previewDialog.getByRole('button', { name: 'Next' }).click()
      await expect(previewDialog.getByRole('status')).toHaveText('Page 2 of 2')
      await page.keyboard.press('Escape')
      await expect(previewDialog).toHaveCount(0)

      // Anonymous access to paid PDF remains unavailable
      const paidProbe = await request.get(
        `/api/v1/products/${bookSlug}/paid-pdf`,
      )
      expect(paidProbe.status()).toBe(404)

      // 19-20. Edit price to ₹249 and verify updated public price
      await page.goto('/admin/products')
      await page
        .locator('tr', { hasText: bookTitle })
        .getByRole('link', { name: 'Edit' })
        .click()
      await page.getByLabel('Selling Price (INR) *').fill('249')
      await page.getByRole('button', { name: 'Save Changes' }).click()
      await expect(page.getByText('eBook updated')).toBeVisible()
      await expect(page.getByText('₹249').first()).toBeVisible()

      await page.goto(`/books/${bookSlug}`)
      await expect(page.getByText('₹249').first()).toBeVisible()

      // 21-22. Unpublish and verify removal from public storefront
      await page.goto('/admin/products')
      await page
        .locator('tr', { hasText: bookTitle })
        .getByRole('button', { name: 'Unpublish' })
        .click()
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Unpublish' })
        .click()
      await expect(
        page
          .locator('tr', { hasText: bookTitle })
          .getByText('Draft', { exact: true }),
      ).toBeVisible()

      const afterUnpub = await request.get(`/api/v1/products/${bookSlug}`)
      expect(afterUnpub.status()).toBe(404)

      // 23-24. Log out securely and verify /admin redirects to /admin/login
      await page.getByRole('button', { name: 'Sign Out' }).click()
      await expect(page).toHaveURL('/admin/login', { timeout: 10000 })
      await page.goto('/admin')
      await expect(page).toHaveURL('/admin/login', { timeout: 10000 })

      expect(consoleErrors).toEqual([])
      expect(pageErrors).toEqual([])
    } finally {
      cleanupTestFixtures(adminEmail, categorySlug, bookSlug)
    }
  })
})
