import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import lighthouse from 'lighthouse'
import { chromium } from '@playwright/test'

const ROOT_DIR = resolve(import.meta.dirname, '..')
const REPORT_DIR = resolve(ROOT_DIR, 'reports/lighthouse')
const PORT = 4175
const TARGET_URL = `http://127.0.0.1:${PORT}/`
const RUN_COUNT = Math.max(
  1,
  Number.parseInt(process.env.LIGHTHOUSE_RUNS ?? '3', 10) || 3,
)

mkdirSync(REPORT_DIR, { recursive: true })

function resolveChromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].filter(Boolean)

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate
    }
  }
  return chromium.executablePath()
}

async function waitForServer(url) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`Timed out waiting for preview server at ${url}`)
}

function scoreValue(lhr, category) {
  const score = lhr.categories[category]?.score
  return typeof score === 'number' ? Math.round(score * 100) : 0
}

function metricValue(lhr, auditId) {
  return lhr.audits[auditId]?.numericValue ?? 0
}

function median(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid]
}

async function runProfile(profile, portNumber) {
  const isDesktop = profile === 'desktop'
  const runs = []

  for (let i = 0; i < RUN_COUNT; i += 1) {
    const result = await lighthouse(
      TARGET_URL,
      {
        port: portNumber,
        output: ['html', 'json'],
        logLevel: 'error',
        onlyCategories: [
          'performance',
          'accessibility',
          'best-practices',
          'seo',
        ],
      },
      {
        extends: 'lighthouse:default',
        settings: {
          formFactor: isDesktop ? 'desktop' : 'mobile',
          screenEmulation: isDesktop
            ? {
                mobile: false,
                width: 1350,
                height: 940,
                deviceScaleFactor: 1,
                disabled: false,
              }
            : {
                mobile: true,
                width: 412,
                height: 823,
                deviceScaleFactor: 1.75,
                disabled: false,
              },
          throttlingMethod: 'simulate',
        },
      },
    )

    if (!result) {
      throw new Error(`Lighthouse returned empty result for ${profile}`)
    }
    runs.push(result)
  }

  // Pick the run whose performance score is closest to the median
  const perfScores = runs.map((r) => scoreValue(r.lhr, 'performance'))
  const medianPerf = median(perfScores)
  let medianRun = runs[0]
  let smallestDiff = Infinity
  for (const run of runs) {
    const diff = Math.abs(scoreValue(run.lhr, 'performance') - medianPerf)
    if (diff < smallestDiff) {
      smallestDiff = diff
      medianRun = run
    }
  }

  const [htmlReport, jsonReport] = medianRun.report
  writeFileSync(resolve(REPORT_DIR, `${profile}.html`), htmlReport, 'utf8')
  writeFileSync(resolve(REPORT_DIR, `${profile}.json`), jsonReport, 'utf8')

  const summary = {
    profile,
    runs: RUN_COUNT,
    scores: {
      performance: Math.round(
        median(runs.map((r) => scoreValue(r.lhr, 'performance'))),
      ),
      accessibility: Math.round(
        median(runs.map((r) => scoreValue(r.lhr, 'accessibility'))),
      ),
      bestPractices: Math.round(
        median(runs.map((r) => scoreValue(r.lhr, 'best-practices'))),
      ),
      seo: Math.round(median(runs.map((r) => scoreValue(r.lhr, 'seo')))),
    },
    metricsMs: {
      fcp: Math.round(
        median(runs.map((r) => metricValue(r.lhr, 'first-contentful-paint'))),
      ),
      lcp: Math.round(
        median(runs.map((r) => metricValue(r.lhr, 'largest-contentful-paint'))),
      ),
      tbt: Math.round(
        median(runs.map((r) => metricValue(r.lhr, 'total-blocking-time'))),
      ),
      cls: Number(
        median(
          runs.map((r) => metricValue(r.lhr, 'cumulative-layout-shift')),
        ).toFixed(4),
      ),
      speedIndex: Math.round(
        median(runs.map((r) => metricValue(r.lhr, 'speed-index'))),
      ),
    },
  }

  return summary
}

const server = spawn(
  'npm',
  [
    'run',
    'preview',
    '--',
    '--host',
    '127.0.0.1',
    '--port',
    String(PORT),
    '--strictPort',
  ],
  { cwd: ROOT_DIR, stdio: 'ignore' },
)

const chromePath = resolveChromePath()
const debuggingPort = 9222
const userDataDir = resolve(ROOT_DIR, 'reports/.chrome-profile')
mkdirSync(userDataDir, { recursive: true })

const chromeProcess = spawn(
  chromePath,
  [
    `--remote-debugging-port=${debuggingPort}`,
    `--user-data-dir=${userDataDir}`,
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
  ],
  { stdio: 'ignore' },
)

async function waitForChrome(port) {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`)
      if (res.ok) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('Timed out waiting for headless Chrome DevTools port')
}

try {
  await waitForServer(TARGET_URL)
  await waitForChrome(debuggingPort)

  const mobileSummary = await runProfile('mobile', debuggingPort)
  const desktopSummary = await runProfile('desktop', debuggingPort)

  console.log(
    JSON.stringify({ mobile: mobileSummary, desktop: desktopSummary }, null, 2),
  )
} finally {
  chromeProcess.kill('SIGTERM')
  server.kill('SIGTERM')
}
