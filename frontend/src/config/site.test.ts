import { afterEach, expect, it, vi } from 'vitest'
afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})
it.each([
  ['  ', 'PrimeEra'],
  [' Preview ', 'Preview'],
])('normalizes site name %j', async (value, expected) => {
  vi.stubEnv('VITE_SITE_NAME', value)
  const { site } = await import('./site')
  expect(site.name).toBe(expected)
})

it('accepts valid env contact email and https Instagram URL while rejecting non-https URLs', async () => {
  vi.stubEnv('VITE_CONTACT_EMAIL', 'support@primeera.in')
  vi.stubEnv('VITE_INSTAGRAM_URL', 'http://instagram.com/primeera')
  let mod = await import('./site')
  expect(mod.site.contactEmail).toBe('support@primeera.in')
  expect(mod.site.instagramUrl).toBeNull()

  vi.resetModules()
  vi.stubEnv('VITE_INSTAGRAM_URL', 'https://instagram.com/primeera')
  mod = await import('./site')
  expect(mod.site.instagramUrl).toBe('https://instagram.com/primeera')
})
