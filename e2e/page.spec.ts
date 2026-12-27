import { expect, test } from '@playwright/test';
import { PAGE_BASE } from '../vite.config';

test('the built page opens on the Matagot title', async ({ page }) => {
    await page.goto('./');

    // The address GitHub Pages gives the repository.
    expect(new URL(page.url()).pathname).toBe('/matagot/');
    await expect(page).toHaveTitle('Matagot');
    await expect(page.getByRole('heading', { name: 'Matagot' })).toBeVisible();
});

// GitHub Pages serves the page under its base path: a file asked for outside that path is missing there.
test('the built page loads its files from its base path', async ({ page }) => {
    const paths: string[] = [];
    page.on('request', (request) => paths.push(new URL(request.url()).pathname));

    await page.goto('./');
    await expect(page.getByRole('heading', { name: 'Matagot' })).toBeVisible();

    // While the page declares no icon, the browser asks for one at the site root on its own: only that request
    // is left out.
    const pagePaths = paths.filter((path) => path !== '/favicon.ico');
    expect(pagePaths.filter((path) => !path.startsWith(PAGE_BASE))).toEqual([]);
});
