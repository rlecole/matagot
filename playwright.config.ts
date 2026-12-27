import { defineConfig, devices } from '@playwright/test';
import { PAGE_BASE } from './vite.config';

const PAGE_URL = new URL(PAGE_BASE, 'http://localhost:4173').href;

// The journeys run against the built page, as it is published.
export default defineConfig({
    testDir: 'e2e',
    forbidOnly: true,
    use: { baseURL: PAGE_URL },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    webServer: {
        command: 'pnpm build && pnpm preview --port 4173 --strictPort',
        url: PAGE_URL,
    },
});
