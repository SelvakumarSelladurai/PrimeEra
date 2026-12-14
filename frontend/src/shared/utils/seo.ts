import type { Product } from '../../types/product.ts'
import type {
  RobotsDirective,
  SeoConfig,
  SeoEnvInput,
} from '../../types/seo.ts'

const LOCAL_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '[::1]',
])

export function validatePublicSiteUrl(
  rawUrl: string | undefined,
): string | null {
  const trimmed = rawUrl?.trim()
  if (!trimmed) return null

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:') {
      return null
    }

    const hostname = parsed.hostname.toLowerCase()
    if (
      LOCAL_HOSTNAMES.has(hostname) ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.localhost')
    ) {
      return null
    }

    const normalizedPath = parsed.pathname.replace(/\/+$/, '')
    return `${parsed.origin}${normalizedPath}`
  } catch {
    return null
  }
}

export function parseAllowIndexing(rawValue: string | undefined): boolean {
  return rawValue?.trim().toLowerCase() === 'true'
}

export function resolveRobotsDirective(
  allowIndexing: boolean,
  siteUrl: string | null,
  hasPlaceholderContent: boolean,
): RobotsDirective {
  if (allowIndexing && siteUrl !== null && !hasPlaceholderContent) {
    return 'index, follow'
  }
  return 'noindex, nofollow'
}

export function buildSeoConfig(
  env: SeoEnvInput,
  hasPlaceholderContent: boolean,
  defaultSiteName = 'PrimeEra',
): SeoConfig {
  const siteName = env.VITE_SITE_NAME?.trim() || defaultSiteName
  const siteUrl = validatePublicSiteUrl(env.VITE_SITE_URL)
  const allowIndexing = parseAllowIndexing(env.VITE_ALLOW_INDEXING)
  const robots = resolveRobotsDirective(
    allowIndexing,
    siteUrl,
    hasPlaceholderContent,
  )

  return {
    siteName,
    title: `${siteName} — Your Next Era Begins Here`,
    description:
      'Discover practical digital books from PrimeEra to help you build better habits, improve focus and create meaningful change.',
    siteUrl,
    allowIndexing,
    robots,
    themeColor: '#101B2D',
    locale: 'en_IN',
    ogImagePath: '/images/og-primeera.png',
    ogImageAlt: `${siteName} — Your Next Era Begins Here`,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    twitterCard: 'summary_large_image',
  }
}

export function buildCanonicalUrl(
  siteUrl: string | null,
  pathname = '/',
): string | null {
  if (!siteUrl) return null
  const normalizedRoute = pathname.startsWith('/') ? pathname : `/${pathname}`
  if (normalizedRoute === '/') {
    return `${siteUrl}/`
  }
  return `${siteUrl}${normalizedRoute.replace(/\/+$/, '')}`
}

export function buildAbsoluteAssetUrl(
  siteUrl: string | null,
  assetPath: string,
): string | null {
  if (!siteUrl) return null
  const normalizedAsset = assetPath.startsWith('/')
    ? assetPath
    : `/${assetPath}`
  return `${siteUrl}${normalizedAsset}`
}

export interface HtmlHeadTagDescriptor {
  readonly tag: 'meta' | 'link' | 'script'
  readonly attrs: Record<string, string>
  readonly children?: string
}

export function buildHtmlSeoTags(
  config: SeoConfig,
  structuredDataNodes: readonly Record<string, unknown>[] = [],
): HtmlHeadTagDescriptor[] {
  const canonicalUrl = buildCanonicalUrl(config.siteUrl, '/')
  const ogImageUrl = buildAbsoluteAssetUrl(config.siteUrl, config.ogImagePath)

  const tags: HtmlHeadTagDescriptor[] = [
    { tag: 'meta', attrs: { name: 'robots', content: config.robots } },
    { tag: 'meta', attrs: { name: 'theme-color', content: config.themeColor } },
    { tag: 'meta', attrs: { property: 'og:type', content: 'website' } },
    { tag: 'meta', attrs: { property: 'og:title', content: config.title } },
    {
      tag: 'meta',
      attrs: { property: 'og:description', content: config.description },
    },
    {
      tag: 'meta',
      attrs: { property: 'og:site_name', content: config.siteName },
    },
    { tag: 'meta', attrs: { property: 'og:locale', content: config.locale } },
    {
      tag: 'meta',
      attrs: { name: 'twitter:card', content: config.twitterCard },
    },
    { tag: 'meta', attrs: { name: 'twitter:title', content: config.title } },
    {
      tag: 'meta',
      attrs: { name: 'twitter:description', content: config.description },
    },
  ]

  if (canonicalUrl) {
    tags.push({
      tag: 'link',
      attrs: { rel: 'canonical', href: canonicalUrl },
    })
    tags.push({
      tag: 'meta',
      attrs: { property: 'og:url', content: canonicalUrl },
    })
  }

  if (ogImageUrl) {
    tags.push(
      { tag: 'meta', attrs: { property: 'og:image', content: ogImageUrl } },
      {
        tag: 'meta',
        attrs: {
          property: 'og:image:width',
          content: String(config.ogImageWidth),
        },
      },
      {
        tag: 'meta',
        attrs: {
          property: 'og:image:height',
          content: String(config.ogImageHeight),
        },
      },
      {
        tag: 'meta',
        attrs: { property: 'og:image:alt', content: config.ogImageAlt },
      },
      { tag: 'meta', attrs: { name: 'twitter:image', content: ogImageUrl } },
      {
        tag: 'meta',
        attrs: { name: 'twitter:image:alt', content: config.ogImageAlt },
      },
    )
  }

  for (const node of structuredDataNodes) {
    tags.push({
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      children: serializeJsonLd(node),
    })
  }

  return tags
}

interface StructuredDataInput {
  readonly seo: SeoConfig
  readonly product: Product
  readonly allowProductSchema?: boolean
  readonly instagramUrl?: string | null
  readonly contactEmail?: string | null
}

/**
 * Generates safe JSON-LD structured data nodes.
 * Placeholder products never emit Product, Book, or Offer schemas.
 */
export function buildStructuredData({
  seo,
  product,
  allowProductSchema = false,
  instagramUrl = null,
  contactEmail = null,
}: StructuredDataInput): Record<string, unknown>[] {
  if (!seo.siteUrl) {
    return []
  }

  const sameAs = instagramUrl ? [instagramUrl] : undefined

  const organization: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: seo.siteName,
    url: seo.siteUrl,
    ...(sameAs ? { sameAs } : {}),
    ...(contactEmail ? { email: contactEmail } : {}),
  }

  const website: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: seo.siteName,
    url: seo.siteUrl,
    description: seo.description,
  }

  const nodes: Record<string, unknown>[] = [organization, website]

  if (allowProductSchema && !product.isPlaceholder) {
    nodes.push({
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: product.title,
      description: product.description,
      bookFormat: 'https://schema.org/EBook',
      inLanguage: product.language,
      publisher: {
        '@type': 'Organization',
        name: seo.siteName,
      },
      offers: {
        '@type': 'Offer',
        price: (product.price.amountMinor / 100).toFixed(2),
        priceCurrency: product.price.currency,
        url: `${seo.siteUrl}/`,
      },
    })
  }

  return nodes
}

export function serializeJsonLd(payload: unknown): string {
  return JSON.stringify(payload).replace(/</g, '\\u003c')
}

export function generateRobotsTxt(
  siteUrl: string | null,
  allowIndexing: boolean,
  hasPlaceholderContent: boolean,
): string {
  if (!allowIndexing || !siteUrl || hasPlaceholderContent) {
    return ['User-agent: *', 'Disallow: /', ''].join('\n')
  }

  return [
    'User-agent: *',
    'Allow: /',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n')
}

export function generateSitemapXml(
  siteUrl: string | null,
  allowIndexing: boolean,
  hasPlaceholderContent: boolean,
  routes: readonly string[] = ['/'],
): string | null {
  if (!allowIndexing || !siteUrl || hasPlaceholderContent) {
    return null
  }

  const urls = routes
    .map((route) => buildCanonicalUrl(siteUrl, route))
    .filter((url): url is string => url !== null)

  if (urls.length === 0) return null

  const entries = urls
    .map(
      (loc) =>
        `  <url>\n    <loc>${loc}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    )
    .join('\n')

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    entries,
    '</urlset>',
    '',
  ].join('\n')
}
