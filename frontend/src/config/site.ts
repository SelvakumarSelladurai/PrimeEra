export const site = {
  name: import.meta.env.VITE_SITE_NAME?.trim() || 'PrimeEra',
  tagline: 'Your Next Era Begins Here.',
} as const
