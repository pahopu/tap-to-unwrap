import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT) || 4321;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}/tap-to-unwrap/`, locale: 'en-US' },
  // The suite runs against the real build, served under the GitHub Pages path.
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/tap-to-unwrap/`,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    // `@once` marks a test the device cannot change the answer of: it runs on desktop only.
    { name: 'android', use: { ...devices['Pixel 7'] }, grepInvert: /@once/ },
    { name: 'iphone', use: { ...devices['iPhone 14'] }, grepInvert: /@once/ },
  ],
});
