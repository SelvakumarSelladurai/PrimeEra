import { describe, expect, it } from 'vitest'
import { createSeoConfig } from '../../config/seo'
import { primaryProduct } from '../../config/product'
import {
  buildCanonicalUrl,
  buildStructuredData,
  generateRobotsTxt,
  generateSitemapXml,
  validatePublicSiteUrl,
} from './seo'

describe('SEO utilities and configuration', () => {
  it('validates public HTTPS URLs and rejects localhost or non-HTTPS URLs', () => {
    expect(validatePublicSiteUrl('https://primeera.in/')).toBe(
      'https://primeera.in',
    )
    expect(validatePublicSiteUrl('https://books.primeera.in/store/')).toBe(
      'https://books.primeera.in/store',
    )
    expect(validatePublicSiteUrl('http://primeera.in')).toBeNull()
    expect(validatePublicSiteUrl('https://localhost:5180')).toBeNull()
    expect(validatePublicSiteUrl('http://127.0.0.1:4173')).toBeNull()
    expect(validatePublicSiteUrl('not a url')).toBeNull()
    expect(validatePublicSiteUrl('')).toBeNull()
  })

  it('keeps indexing disabled by default and while placeholder content exists', () => {
    const defaultSeo = createSeoConfig({})
    expect(defaultSeo.robots).toBe('noindex, nofollow')
    expect(defaultSeo.siteUrl).toBeNull()

    const placeholderWithUrl = createSeoConfig(
      {
        VITE_SITE_URL: 'https://primeera.in',
        VITE_ALLOW_INDEXING: 'true',
      },
      true,
    )
    expect(placeholderWithUrl.robots).toBe('noindex, nofollow')

    const liveSeo = createSeoConfig(
      {
        VITE_SITE_URL: 'https://primeera.in',
        VITE_ALLOW_INDEXING: 'true',
      },
      false,
    )
    expect(liveSeo.robots).toBe('index, follow')
    expect(buildCanonicalUrl(liveSeo.siteUrl, '/')).toBe('https://primeera.in/')
  })

  it('excludes placeholder Product/Book/Offer structured data', () => {
    const seoWithDomain = createSeoConfig({
      VITE_SITE_URL: 'https://primeera.in',
    })
    const nodes = buildStructuredData({
      seo: seoWithDomain,
      product: primaryProduct,
      allowProductSchema: true,
    })

    const types = nodes.map((node) => node['@type'])
    expect(types).toEqual(['Organization', 'WebSite'])
    expect(types).not.toContain('Product')
    expect(types).not.toContain('Book')
    expect(types).not.toContain('Offer')
  })

  it('emits Book schema only when product is verified non-placeholder and allowed', () => {
    const seoWithDomain = createSeoConfig(
      {
        VITE_SITE_URL: 'https://primeera.in',
        VITE_ALLOW_INDEXING: 'true',
      },
      false,
    )
    const nodes = buildStructuredData({
      seo: seoWithDomain,
      product: { ...primaryProduct, isPlaceholder: false },
      allowProductSchema: true,
    })

    const types = nodes.map((node) => node['@type'])
    expect(types).toEqual(['Organization', 'WebSite', 'Book'])
  })

  it('generates safe robots.txt and omits sitemap when indexing is disabled', () => {
    expect(generateRobotsTxt(null, false, true)).toBe(
      'User-agent: *\nDisallow: /\n',
    )
    expect(generateSitemapXml('https://primeera.in', true, true)).toBeNull()

    expect(generateRobotsTxt('https://primeera.in', true, false)).toContain(
      'Sitemap: https://primeera.in/sitemap.xml',
    )
    expect(generateSitemapXml('https://primeera.in', true, false)).toContain(
      '<loc>https://primeera.in/</loc>',
    )
  })
})
