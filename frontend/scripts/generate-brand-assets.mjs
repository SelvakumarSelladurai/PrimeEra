import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'

const ROOT_DIR = resolve(import.meta.dirname, '..')
const PUBLIC_DIR = resolve(ROOT_DIR, 'public')
const ICONS_DIR = resolve(PUBLIC_DIR, 'icons')
const IMAGES_DIR = resolve(PUBLIC_DIR, 'images')

mkdirSync(ICONS_DIR, { recursive: true })
mkdirSync(IMAGES_DIR, { recursive: true })

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 36 36" fill="none">
  <rect width="36" height="36" rx="9" fill="#101B2D"/>
  <rect x="0.75" y="0.75" width="34.5" height="34.5" rx="8.25" stroke="#D6B77A" stroke-opacity="0.35" stroke-width="1.5"/>
  <path d="M7 10Q13 10 18 14Q23 10 29 10V23Q23 23 18 27Q13 23 7 23Z M18 14V27" stroke="#D6B77A" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/>
</svg>
`

/**
 * Builds a minimal valid multi-image ICO file using PNG payloads (Vista+ standard).
 */
function buildIcoFromPngs(entries) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type 1 = ICO
  header.writeUInt16LE(entries.length, 4)

  const dirSize = 16 * entries.length
  let offset = 6 + dirSize
  const dirBuffers = []
  const dataBuffers = []

  for (const { size, buffer } of entries) {
    const dir = Buffer.alloc(16)
    dir.writeUInt8(size === 256 ? 0 : size, 0)
    dir.writeUInt8(size === 256 ? 0 : size, 1)
    dir.writeUInt8(0, 2) // color palette
    dir.writeUInt8(0, 3) // reserved
    dir.writeUInt16LE(1, 4) // color planes
    dir.writeUInt16LE(32, 6) // bits per pixel
    dir.writeUInt32LE(buffer.length, 8)
    dir.writeUInt32LE(offset, 12)
    dirBuffers.push(dir)
    dataBuffers.push(buffer)
    offset += buffer.length
  }

  return Buffer.concat([header, ...dirBuffers, ...dataBuffers])
}

function loadFontDataUrl(packagePath) {
  const fontBuffer = readFileSync(
    resolve(ROOT_DIR, 'node_modules', packagePath),
  )
  return `data:font/woff2;base64,${fontBuffer.toString('base64')}`
}

const jakartaFontDataUrl = loadFontDataUrl(
  '@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2',
)
const interFontDataUrl = loadFontDataUrl(
  '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
)

const OG_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <style>
      @font-face {
        font-family: 'Plus Jakarta Sans Variable';
        font-style: normal;
        font-weight: 400 800;
        src: url('${jakartaFontDataUrl}') format('woff2');
      }
      @font-face {
        font-family: 'Inter Variable';
        font-style: normal;
        font-weight: 400 600;
        src: url('${interFontDataUrl}') format('woff2');
      }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        width: 1200px;
        height: 630px;
        background: #101B2D;
        color: #F8F7F4;
        font-family: 'Inter Variable', sans-serif;
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        overflow: hidden;
      }
      .frame {
        position: absolute;
        inset: 28px;
        border: 1px solid rgba(214, 183, 122, 0.28);
        border-radius: 16px;
        pointer-events: none;
      }
      .glow-circle {
        position: absolute;
        right: -120px;
        top: -120px;
        width: 560px;
        height: 560px;
        border-radius: 9999px;
        border: 1px solid rgba(214, 183, 122, 0.14);
      }
      .container {
        width: 100%;
        padding: 76px 88px;
        display: grid;
        grid-template-columns: 1.25fr 0.75fr;
        gap: 56px;
        align-items: center;
        position: relative;
        z-index: 2;
      }
      .left {
        display: flex;
        flex-direction: column;
        gap: 24px;
      }
      .brand {
        display: inline-flex;
        align-items: center;
        gap: 14px;
        font-family: 'Plus Jakarta Sans Variable', sans-serif;
        font-weight: 800;
        font-size: 30px;
        letter-spacing: -0.02em;
        color: #F8F7F4;
      }
      .eyebrow {
        display: inline-flex;
        align-items: center;
        gap: 12px;
        font-family: 'Plus Jakarta Sans Variable', sans-serif;
        font-size: 13px;
        font-weight: 600;
        letter-spacing: 0.2em;
        text-transform: uppercase;
        color: #D6B77A;
      }
      .eyebrow-bar {
        width: 28px;
        height: 1.5px;
        background: #D6B77A;
      }
      h1 {
        font-family: 'Plus Jakarta Sans Variable', sans-serif;
        font-weight: 700;
        font-size: 62px;
        line-height: 1.07;
        letter-spacing: -0.03em;
        color: #F8F7F4;
      }
      .subtitle {
        font-size: 22px;
        line-height: 1.5;
        color: rgba(248, 247, 244, 0.82);
        max-width: 580px;
      }
      .book-wrap {
        display: flex;
        justify-content: center;
        position: relative;
      }
      .book-pages {
        position: relative;
        width: 288px;
        height: 400px;
      }
      .pages-edge {
        position: absolute;
        top: 10px;
        bottom: 10px;
        right: -12px;
        width: 18px;
        border-radius: 0 6px 6px 0;
        background: linear-gradient(90deg, #D5CFC2 0%, #F1EDE4 55%, #E0DACD 100%);
      }
      .cover {
        position: relative;
        width: 100%;
        height: 100%;
        background: #142238;
        border: 1px solid rgba(214, 183, 122, 0.45);
        border-radius: 4px 12px 12px 4px;
        padding: 28px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        box-shadow: 0 32px 64px -18px rgba(0, 0, 0, 0.65);
        overflow: hidden;
      }
      .cover-inner-frame {
        position: absolute;
        inset: 14px;
        border: 1px solid rgba(214, 183, 122, 0.28);
        border-radius: 3px;
      }
      .cover-top {
        font-family: 'Plus Jakarta Sans Variable', sans-serif;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.24em;
        color: #D6B77A;
        text-transform: uppercase;
        position: relative;
        z-index: 2;
      }
      .cover-mid {
        display: flex;
        flex-direction: column;
        gap: 12px;
        position: relative;
        z-index: 2;
      }
      .cover-rule {
        width: 36px;
        height: 2px;
        background: #D6B77A;
      }
      .cover-title {
        font-family: 'Plus Jakarta Sans Variable', sans-serif;
        font-size: 32px;
        font-weight: 700;
        line-height: 1.08;
        letter-spacing: -0.02em;
        color: #F8F7F4;
      }
      .cover-desc {
        font-size: 13px;
        line-height: 1.5;
        color: rgba(248, 247, 244, 0.78);
      }
      .cover-foot {
        border-top: 1px solid rgba(214, 183, 122, 0.25);
        padding-top: 12px;
        display: flex;
        justify-content: space-between;
        font-size: 10px;
        letter-spacing: 0.16em;
        color: #D6B77A;
        text-transform: uppercase;
        position: relative;
        z-index: 2;
      }
    </style>
  </head>
  <body>
    <div class="frame"></div>
    <div class="glow-circle"></div>
    <div class="container">
      <div class="left">
        <div class="brand">
          <svg width="42" height="42" viewBox="0 0 36 36" fill="none">
            <rect width="36" height="36" rx="9" fill="rgba(248,247,244,0.08)" stroke="rgba(214,183,122,0.5)" stroke-width="1.2"/>
            <path d="M7 10Q13 10 18 14Q23 10 29 10V23Q23 23 18 27Q13 23 7 23Z M18 14V27" stroke="#D6B77A" stroke-width="1.8" stroke-linejoin="round"/>
          </svg>
          <span>PrimeEra</span>
        </div>
        <div class="eyebrow">
          <span class="eyebrow-bar"></span>
          <span>Digital Publishing</span>
        </div>
        <h1>Your Next Era<br />Begins Here.</h1>
        <p class="subtitle">
          Practical digital books designed to help you build better habits, stronger focus, and a more intentional life.
        </p>
      </div>
      <div class="book-wrap">
        <div class="book-pages">
          <div class="pages-edge"></div>
          <div class="cover">
            <div class="cover-inner-frame"></div>
            <svg viewBox="0 0 240 240" style="position:absolute;top:50%;left:50%;width:74%;height:74%;transform:translate(-50%,-50%);opacity:0.22" fill="none">
              <circle cx="120" cy="120" r="88" stroke="#D6B77A" stroke-width="1"/>
              <circle cx="120" cy="120" r="60" stroke="#D6B77A" stroke-width="0.8" stroke-dasharray="3 5"/>
              <path d="M32 138 Q120 72 208 138" stroke="#D6B77A" stroke-width="1.2"/>
              <line x1="24" y1="138" x2="216" y2="138" stroke="#D6B77A" stroke-width="0.9"/>
            </svg>
            <div class="cover-top">PrimeEra</div>
            <div class="cover-mid">
              <div class="cover-rule"></div>
              <div class="cover-title">Digital<br />Editions</div>
              <div class="cover-desc">Focused reading for lasting habits and calm daily execution.</div>
            </div>
            <div class="cover-foot">
              <span>PDF Edition</span>
              <span>English</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </body>
</html>
`

writeFileSync(resolve(PUBLIC_DIR, 'favicon.svg'), FAVICON_SVG, 'utf8')

const manifest = {
  name: 'PrimeEra',
  short_name: 'PrimeEra',
  description: 'Your Next Era Begins Here.',
  start_url: '/',
  display: 'browser',
  background_color: '#F8F7F4',
  theme_color: '#101B2D',
  icons: [
    {
      src: '/icons/icon-192x192.png',
      sizes: '192x192',
      type: 'image/png',
    },
    {
      src: '/icons/icon-512x512.png',
      sizes: '512x512',
      type: 'image/png',
    },
  ],
}
writeFileSync(
  resolve(PUBLIC_DIR, 'site.webmanifest'),
  `${JSON.stringify(manifest, null, 2)}\n`,
  'utf8',
)

const browser = await chromium.launch()
try {
  const iconSizes = [
    { size: 16, file: 'favicon-16x16.png' },
    { size: 32, file: 'favicon-32x32.png' },
    { size: 180, file: 'apple-touch-icon.png' },
    { size: 192, file: 'icon-192x192.png' },
    { size: 512, file: 'icon-512x512.png' },
  ]

  const icoEntries = []
  for (const { size, file } of iconSizes) {
    const page = await browser.newPage({
      viewport: { width: size, height: size },
      deviceScaleFactor: 1,
    })
    await page.setContent(
      `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;background:transparent;display:flex;">${FAVICON_SVG.replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body></html>`,
    )
    const buffer = await page.screenshot({
      type: 'png',
      omitBackground: true,
    })
    writeFileSync(resolve(ICONS_DIR, file), buffer)
    if (size === 16 || size === 32) {
      icoEntries.push({ size, buffer })
    }
    await page.close()
  }

  writeFileSync(
    resolve(PUBLIC_DIR, 'favicon.ico'),
    buildIcoFromPngs(icoEntries),
  )

  const ogPage = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  })
  await ogPage.setContent(OG_HTML, { waitUntil: 'load' })
  await ogPage.evaluate(() => document.fonts.ready)
  await ogPage.screenshot({
    path: resolve(IMAGES_DIR, 'og-primeera.png'),
    type: 'png',
  })
  await ogPage.close()
  console.log('Generated PrimeEra favicons, webmanifest, and og-primeera.png')
} finally {
  await browser.close()
}
