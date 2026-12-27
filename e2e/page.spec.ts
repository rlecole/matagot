import { expect, test } from '@playwright/test';

test('the built page opens on the Matagot title', async ({ page }) => {
    await page.goto('./');

    await expect(page).toHaveTitle('Matagot');
    await expect(page.getByRole('heading', { name: 'Matagot' })).toBeVisible();
});

// GitHub Pages serves the page under /matagot/: a file asked for outside that path is missing there.
test('the built page loads its files from the /matagot/ path', async ({ page }) => {
    const paths: string[] = [];
    page.on('request', (request) => paths.push(new URL(request.url()).pathname));

    await page.goto('./');
    await expect(page.getByRole('heading', { name: 'Matagot' })).toBeVisible();

    expect(paths.filter((path) => !path.startsWith('/matagot/'))).toEqual([]);
});
