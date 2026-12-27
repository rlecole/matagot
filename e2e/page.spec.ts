import { expect, test } from '@playwright/test';

test('the built page opens on the Matagot title', async ({ page }) => {
    await page.goto('./');

    await expect(page).toHaveTitle('Matagot');
    await expect(page.getByRole('heading', { name: 'Matagot' })).toBeVisible();
});
