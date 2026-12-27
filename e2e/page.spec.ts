import { expect, test } from '@playwright/test';

test('the owner signs in and reaches the home screen with the date of the day', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-03-14T10:00:00'));
    await page.goto('./');

    await expect(page).toHaveTitle('Matagot');
    const icon = await page.locator('link[rel="icon"]').getAttribute('href');
    expect(icon).not.toBeNull();
    const iconResponse = await page.request.get(icon ?? '');
    expect(iconResponse.status()).toBe(200);
    expect(iconResponse.headers()['content-type']).toContain('image/svg+xml');
    await expect(page.getByRole('img', { name: 'Matagot' })).toBeVisible();
    await expect(page.getByRole('heading')).toHaveCount(0);

    await page.getByRole('button', { name: 'Sign in with Google' }).click();

    await expect(page.getByRole('heading', { name: 'Matagot' })).toBeVisible();
    await expect(page.getByText('Saturday, March 14')).toBeVisible();
});
