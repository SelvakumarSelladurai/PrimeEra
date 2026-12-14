import { existsSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { primaryProduct } from './src/config/product.ts'
import {
  buildHtmlSeoTags,
  buildSeoConfig,
  buildStructuredData,
  generateRobotsTxt,
  generateSitemapXml,
} from './src/shared/utils/seo.ts'

function primeeraSeoPlugin(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const seoConfig = buildSeoConfig(env, primaryProduct.isPlaceholder)
  const structuredData = buildStructuredData({
    seo: seoConfig,
    product: primaryProduct,
    allowProductSchema: false,
  })

  return {
    name: 'primeera-seo-plugin',
    transformIndexHtml(html) {
      const cleanedHtml = html
        .replace(
          /<title>[\s\S]*?<\/title>/,
          `<title>${seoConfig.title}</title>`,
        )
        .replace(
          /<meta\s+name="description"[\s\S]*?\/>/,
          `<meta name="description" content="${seoConfig.description}" />`,
        )
        .replace(/<meta\s+name="robots"[\s\S]*?\/>/, '')
        .replace(/<meta\s+name="theme-color"[\s\S]*?\/>/, '')

      return {
        html: cleanedHtml,
        tags: buildHtmlSeoTags(seoConfig, structuredData).map((descriptor) => ({
          tag: descriptor.tag,
          attrs: descriptor.attrs,
          children: descriptor.children,
          injectTo: 'head',
        })),
      }
    },
    closeBundle() {
      const distDir = resolve(process.cwd(), 'dist')
      if (!existsSync(distDir)) return

      const robotsContent = generateRobotsTxt(
        seoConfig.siteUrl,
        seoConfig.allowIndexing,
        primaryProduct.isPlaceholder,
      )
      writeFileSync(resolve(distDir, 'robots.txt'), robotsContent, 'utf8')

      const sitemapPath = resolve(distDir, 'sitemap.xml')
      const sitemapContent = generateSitemapXml(
        seoConfig.siteUrl,
        seoConfig.allowIndexing,
        primaryProduct.isPlaceholder,
      )
      if (sitemapContent) {
        writeFileSync(sitemapPath, sitemapContent, 'utf8')
      } else if (existsSync(sitemapPath)) {
        rmSync(sitemapPath)
      }
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), primeeraSeoPlugin(mode)],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
    },
  },
}))
