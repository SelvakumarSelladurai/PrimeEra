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
