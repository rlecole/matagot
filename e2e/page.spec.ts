import { expect, test } from '@playwright/test';

test('the owner signs in and reaches the home screen with the date of the day', async ({ page }) => {
    await page.goto('./');

    await expect(page).toHaveTitle('Matagot');
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /\.svg$/);
    await expect(page.getByRole('img', { name: 'Matagot' })).toBeVisible();
    await expect(page.getByRole('heading')).toHaveCount(0);

    await page.getByRole('button', { name: 'Sign in with Google' }).click();

    await expect(page.getByRole('heading', { name: 'Matagot' })).toBeVisible();
    const today = await page.evaluate(() =>
        new Date().toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' }),
    );
    await expect(page.getByText(today)).toBeVisible();
});
