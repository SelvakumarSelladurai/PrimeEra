import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadEnv } from 'vite'

const ROOT_DIR = resolve(import.meta.dirname, '..')
const DIST_DIR = resolve(ROOT_DIR, 'dist')
const LOCAL_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '[::1]',
])

function validatePublicUrl(rawUrl) {
  const trimmed = rawUrl?.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:') return null
    const host = parsed.hostname.toLowerCase()
    if (
      LOCAL_HOSTNAMES.has(host) ||
      host.endsWith('.local') ||
      host.endsWith('.localhost')
    ) {
      return null
    }
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`
  } catch {
    return null
  }
}

const mode = process.env.MODE || 'production'
const env = loadEnv(mode, ROOT_DIR, 'VITE_')
const siteUrl = validatePublicUrl(env.VITE_SITE_URL)
const allowIndexing = env.VITE_ALLOW_INDEXING?.trim().toLowerCase() === 'true'
const hasPlaceholderContent =
  process.env.PRIMEERA_PLACEHOLDER_CONTENT !== 'false'

mkdirSync(DIST_DIR, { recursive: true })

const robotsTxt =
  allowIndexing && siteUrl && !hasPlaceholderContent
    ? ['User-agent: *', 'Allow: /', `Sitemap: ${siteUrl}/sitemap.xml`, ''].join(
        '\n',
      )
    : ['User-agent: *', 'Disallow: /', ''].join('\n')

writeFileSync(resolve(DIST_DIR, 'robots.txt'), robotsTxt, 'utf8')

const sitemapPath = resolve(DIST_DIR, 'sitemap.xml')
if (allowIndexing && siteUrl && !hasPlaceholderContent) {
  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <url>',
    `    <loc>${siteUrl}/</loc>`,
    '    <changefreq>weekly</changefreq>',
    '    <priority>1.0</priority>',
    '  </url>',
    '</urlset>',
    '',
  ].join('\n')
  writeFileSync(sitemapPath, sitemapXml, 'utf8')
} else if (existsSync(sitemapPath)) {
  rmSync(sitemapPath)
}

console.log(
  `Generated SEO assets in dist/ (indexing=${allowIndexing && Boolean(siteUrl) && !hasPlaceholderContent})`,
)
