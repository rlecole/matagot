import { expect, test } from '@playwright/test';

test('the owner signs in and reaches the home screen', async ({ page }) => {
    await page.goto('./');

    await expect(page).toHaveTitle('Matagot');
    const icon = await page.locator('link[rel="icon"]').getAttribute('href');
    expect(icon).not.toBeNull();
    const iconResponse = await page.request.get(icon ?? '');
    expect(iconResponse.status()).toBe(200);
    expect(iconResponse.headers()['content-type']).toContain('image/svg+xml');

    await page.getByRole('button', { name: 'Sign in with Google' }).click();

    await expect(page.getByRole('heading', { name: 'Matagot' })).toBeVisible();
});

// GitHub Pages serves the page under /matagot/: a file asked for outside that path is missing there.
test('the built page loads its files from the /matagot/ path', async ({ page }) => {
    const paths: string[] = [];
    page.on('request', (request) => paths.push(new URL(request.url()).pathname));

    await page.goto('./');
    await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();

    // While the page declares no icon, the browser asks for one at the site root on its own: only that request
    // is left out.
    const pagePaths = paths.filter((path) => path !== '/favicon.ico');
    expect(pagePaths.filter((path) => !path.startsWith('/matagot/'))).toEqual([]);
});
