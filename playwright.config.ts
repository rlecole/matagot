import { defineConfig, devices } from '@playwright/test';

// The journeys run against the built page, served under the same path as on GitHub Pages.
export default defineConfig({
    testDir: 'e2e',
    forbidOnly: true,
    use: { baseURL: 'http://localhost:4173/matagot/' },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    webServer: {
        command: 'pnpm build && pnpm preview --port 4173 --strictPort',
        url: 'http://localhost:4173/matagot/',
    },
});
