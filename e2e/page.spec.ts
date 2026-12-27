import { expect, test } from '@playwright/test';

// Stands in for Google's sign-in script, so no journey reaches Google: its token client gives a token at once,
// as when the Owner agrees in Google's window.
const STAND_IN_GOOGLE = `window.google = { accounts: { oauth2: {
    initTokenClient: (config) => ({
        requestAccessToken: () => config.callback({ access_token: 'token-1', expires_in: 3599, scope: config.scope }),
    }),
    hasGrantedAllScopes: (response, ...scopes) => scopes.every((scope) => response.scope.split(' ').includes(scope)),
} } };`;

test.beforeEach(async ({ page }) => {
    await page.route('https://accounts.google.com/**', (route) =>
        route.fulfill({ contentType: 'text/javascript', body: STAND_IN_GOOGLE }),
    );
});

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
    await expect(page.getByText(/^Sign in again before .+ to keep the page working\.$/)).toBeVisible();
});

test('the sign-in is kept in memory only, so a reload asks to sign in again', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    await expect(page.getByRole('heading', { name: 'Matagot' })).toBeVisible();

    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
    await page.reload();

    await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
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

test("the owner opens a Cat's settings, tries a change and comes back home with it", async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    const card = page.getByRole('article', { name: 'Cat A' });
    await card.getByRole('button', { name: 'Edit' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Cat A' })).toBeVisible();
    const morning = page.getByRole('region', { name: 'Morning' });
    const before = await morning.textContent();
    await page.getByRole('button', { name: 'Raise the Portion size' }).click();
    await expect(morning).not.toHaveText(before ?? '');
    await expect(page.getByRole('region', { name: 'Unsaved changes' })).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();

    await expect(card.getByTestId('basis')).toContainText('81%');
    await expect(page.getByRole('region', { name: 'Unsaved changes' })).toBeVisible();
});

test('the owner tries a Can amount on a card and saves it', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    const bar = page.getByRole('region', { name: 'Unsaved changes' });
    const catA = page.getByRole('article', { name: 'Cat A' });
    const morningCans = catA.getByRole('group', { name: 'Morning' });
    await expect(morningCans.getByText('0', { exact: true })).toBeVisible();

    await catA.getByRole('button', { name: 'More in the morning' }).click();
    await expect(bar).toBeVisible();
    await bar.getByRole('button', { name: 'Save' }).click();

    await expect(bar).toBeHidden();
    await expect(morningCans.getByText('¼', { exact: true })).toBeVisible();
});

// The component tests cannot drag a slider: only a real browser moves it.
test('the owner moves the Morning share slider and the tiles follow it', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    await page.getByRole('article', { name: 'Cat A' }).getByRole('button', { name: 'Edit' }).click();

    await page.getByRole('slider', { name: 'Morning share' }).fill('100');

    // Cat A's day holds 30 g of Pellets: at 100% the morning gets them all and the evening none.
    const pelletsAt = (meal: string) =>
        page.getByRole('region', { name: meal }).getByRole('listitem').filter({ hasText: 'Pellets' });
    await expect(pelletsAt('Morning')).toHaveText(/^30 g Pellets/);
    await expect(pelletsAt('Evening')).toHaveText(/^0 g Pellets/);
    await expect(page.getByRole('region', { name: 'Unsaved changes' })).toBeVisible();
});
