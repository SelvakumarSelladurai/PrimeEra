import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173'

const projects = [
  {
    name: 'chromium',
    use: { ...devices['Desktop Chrome'] },
  },
  {
    name: 'webkit',
    use: { ...devices['Desktop Safari'] },
  },
]

if (process.env.PLAYWRIGHT_FIREFOX === 'true') {
  projects.push({
    name: 'firefox',
    use: { ...devices['Desktop Firefox'] },
  })
}

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  use: { baseURL },
  projects,
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL,
  },
})
