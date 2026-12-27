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
    const urls: URL[] = [];
    page.on('request', (request) => urls.push(new URL(request.url())));

    await page.goto('./');
    await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();

    // Requests to other sites, such as Google's sign-in, are not files of the page.
    const { origin } = new URL(page.url());
    const paths = urls.filter((url) => url.origin === origin).map((url) => url.pathname);
    expect(paths.filter((path) => !path.startsWith('/matagot/'))).toEqual([]);
});
