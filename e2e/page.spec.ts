import { expect, type Locator, type Page, test } from '@playwright/test';
import { standInDrive } from '../src/infrastructure/google/mocks/standInDrive';

// Stands in for Google's sign-in script, so no journey reaches Google: its token client gives a token at once,
// as when the Owner agrees in Google's window, and a new one at each Sign-in: token-1, then token-2.
const STAND_IN_GOOGLE = `let tokens = 0;
window.google = { accounts: { oauth2: {
    initTokenClient: (config) => ({
        requestAccessToken: () => {
            tokens += 1;
            config.callback({ access_token: 'token-' + tokens, expires_in: 3599, scope: config.scope });
        },
    }),
    hasGrantedAllScopes: (response, ...scopes) => scopes.every((scope) => response.scope.split(' ').includes(scope)),
} } };`;

// The worked case of Cat A, in the first format of the Settings file: it opens with 30 g of Pellets a day and half a
// Can in the evening.
const CAT_A = {
    id: 'cat-a',
    name: 'Cat A',
    referenceWeightLb: 11,
    activityLevel: 'low',
    portionSize: 80,
    morningShare: 60,
    pellets: [{ foodId: 'digestive-care', share: 100 }],
    wetFoods: [{ foodId: 'digestive-care-loaf', morningQuarterCans: 0, eveningQuarterCans: 2 }],
};
const DRIVE_HEADERS = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-allow-methods': 'GET, POST, PATCH',
};

// Stands in for Drive, so no journey reaches Google: it holds the Settings file given, or none.
const driveHolding = async (page: Page, settingsFile?: unknown) => {
    const drive = standInDrive({ token: 'token-1' });
    if (settingsFile !== undefined) {
        drive.addFile({ modifiedTime: new Date('2026-12-01'), content: JSON.stringify(settingsFile) });
    }
    await page.route('https://www.googleapis.com/**', async (route) => {
        const request = route.request();
        if (request.method() === 'OPTIONS') {
            await route.fulfill({ status: 204, headers: DRIVE_HEADERS });
            return;
        }
        const answer = await drive.fetch(request.url(), {
            method: request.method(),
            headers: request.headers(),
            body: request.postData() ?? undefined,
        });
        await route.fulfill({ status: answer.status, headers: DRIVE_HEADERS, body: await answer.text() });
    });
    return drive;
};

// The block of Cat A's Wet food on its card, with its daily Can stepper.
const loafOf = (catA: Locator) => catA.getByRole('group', { name: 'Digestive Care Loaf in Sauce' });

// The Owner signed in on a Drive holding Cat A: its card, and the bar that shows while a change is unsaved.
const signedInWithCatA = async (page: Page) => {
    const drive = await driveHolding(page, { formatVersion: 1, cats: [CAT_A] });
    await page.goto('./');
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    return {
        drive,
        bar: page.getByRole('region', { name: 'Unsaved changes' }),
        catA: page.getByRole('article', { name: 'Cat A' }),
    };
};

test.beforeEach(async ({ page }) => {
    await page.route('https://accounts.google.com/**', (route) =>
        route.fulfill({ contentType: 'text/javascript', body: STAND_IN_GOOGLE }),
    );
});

test('the page holds no Cat of its own: with no Settings file in Drive, it shows none', async ({ page }) => {
    await driveHolding(page);
    await page.goto('./');
    await page.getByRole('button', { name: 'Sign in with Google' }).click();

    await expect(page.getByRole('alert')).toContainText('No Settings file');
    await page.getByRole('button', { name: 'Start empty' }).click();

    await expect(page.getByRole('heading', { name: 'Matagot' })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(0);
});

test('the owner signs in and reaches the home screen', async ({ page }) => {
    await driveHolding(page, { formatVersion: 1, cats: [CAT_A] });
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
    await driveHolding(page, { formatVersion: 1, cats: [CAT_A] });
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
    await driveHolding(page, { formatVersion: 1, cats: [CAT_A] });
    await page.goto('./');
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    const card = page.getByRole('article', { name: 'Cat A' });
    await card.getByRole('button', { name: 'Edit' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Cat A' })).toBeVisible();
    // 40 g a day and half a Can in the evening, Cat A's Morning share converted to 45% of the whole day.
    await page.getByRole('textbox', { name: 'Daily grams of Digestive Care' }).fill('40');
    await expect(page.getByRole('region', { name: 'Morning' })).toContainText('22 g');
    await expect(page.getByRole('region', { name: 'Unsaved changes' })).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();

    await expect(card.getByRole('region', { name: 'Morning' })).toContainText('22 g');
    await expect(page.getByRole('region', { name: 'Unsaved changes' })).toBeVisible();
});

test('the owner tries a Can amount on a card and saves it to Drive', async ({ page }) => {
    const { drive, bar, catA } = await signedInWithCatA(page);
    await expect(loafOf(catA).getByText('½', { exact: true })).toBeVisible();

    await catA.getByRole('button', { name: 'More a day' }).click();
    await expect(bar).toBeVisible();
    await bar.getByRole('button', { name: 'Save' }).click();

    await expect(bar).toBeHidden();
    await expect(loafOf(catA).getByText('¾', { exact: true })).toBeVisible();
    expect(JSON.parse(drive.files[0].content)).toMatchObject({ cats: [{ wetFoods: [{ dailyQuarterCans: 3 }] }] });
});

test('the owner saves twice in one visit, and both Saves reach Drive', async ({ page }) => {
    const { drive, bar, catA } = await signedInWithCatA(page);
    const more = catA.getByRole('button', { name: 'More a day' });

    await more.click();
    await bar.getByRole('button', { name: 'Save' }).click();
    await expect(bar).toBeHidden();
    await more.click();
    await bar.getByRole('button', { name: 'Save' }).click();

    await expect(bar).toBeHidden();
    await expect(loafOf(catA).getByText('1', { exact: true })).toBeVisible();
    expect(JSON.parse(drive.files[0].content)).toMatchObject({ cats: [{ wetFoods: [{ dailyQuarterCans: 4 }] }] });
});

test('the token runs out before a Save: the owner signs in again and the try-out is saved', async ({ page }) => {
    const { drive, bar, catA } = await signedInWithCatA(page);
    await catA.getByRole('button', { name: 'More a day' }).click();
    drive.acceptOnly('token-2');

    await bar.getByRole('button', { name: 'Save' }).click();
    await expect(bar.getByRole('alert', { name: 'Save failed' })).toBeVisible();
    expect(JSON.parse(drive.files[0].content)).toMatchObject({ cats: [{ wetFoods: [{ eveningQuarterCans: 2 }] }] });
    await bar.getByRole('button', { name: 'Sign in and try again' }).click();

    await expect(bar).toBeHidden();
    await expect(loafOf(catA).getByText('¾', { exact: true })).toBeVisible();
    expect(JSON.parse(drive.files[0].content)).toMatchObject({ cats: [{ wetFoods: [{ dailyQuarterCans: 3 }] }] });
});

// The component tests cannot drag a slider: only a real browser moves it.
test('the owner moves the Morning share slider and the tiles follow it', async ({ page }) => {
    await driveHolding(page, { formatVersion: 1, cats: [CAT_A] });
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

test("the owner serves Cat A's foods at one Meal each: the tiles follow, the slider greys out, Save keeps it", async ({
    page,
}) => {
    const { drive, bar } = await signedInWithCatA(page);
    await page.getByRole('article', { name: 'Cat A' }).getByRole('button', { name: 'Edit' }).click();
    const servingTimeOf = (food: string) =>
        page.getByRole('group', { name: food, exact: true }).getByRole('combobox', { name: 'Serving time' });

    await servingTimeOf('Digestive Care').selectOption('Evening only');
    await servingTimeOf('Digestive Care Loaf in Sauce').selectOption('Morning only');

    // The spec's worked case with nothing at both Meals: half a Can in the morning, 30 g in the evening.
    const morning = page.getByRole('region', { name: 'Morning' });
    const evening = page.getByRole('region', { name: 'Evening' });
    await expect(morning).toContainText('half a can');
    await expect(morning).not.toContainText('Pellets');
    await expect(evening).toContainText('30 g Pellets');
    await expect(evening).not.toContainText('Loaf in Sauce');
    await expect(page.getByRole('slider', { name: 'Morning share' })).toBeDisabled();
    await expect(page.getByText('No food is served at both Meals, so the Serving times set the split.')).toBeVisible();
    await bar.getByRole('button', { name: 'Save' }).click();

    await expect(bar).toBeHidden();
    expect(JSON.parse(drive.files[0].content)).toMatchObject({
        cats: [{ morningShare: 45, pellets: [{ servingTime: 'evening' }], wetFoods: [{ servingTime: 'morning' }] }],
    });
});

// Cat B eats one pellet food, so its percent field shows beside its daily grams, and one Wet food, so the longest
// name of the catalog is offered in "+ Add wet food".
const CAT_B = {
    id: 'cat-b',
    name: 'Cat B',
    measuredWeightLb: 11,
    morningShare: 50,
    calorieTarget: 250,
    pellets: [{ foodId: 'digestive-care', column: 'low', dailyGrams: 40, servingTime: 'both' }],
    wetFoods: [{ foodId: 'digestive-care-loaf', column: 'low', dailyQuarterCans: 2, servingTime: 'evening' }],
};

const boxOf = async (locator: Locator) => {
    const box = await locator.boundingBox();
    if (box === null) {
        throw new Error('The element is not shown.');
    }
    return { left: box.x, right: box.x + box.width, top: box.y, bottom: box.y + box.height };
};

// The Owner on Cat B's settings screen, with a change not saved yet.
const catBSettingsWithAChange = async (page: Page, width: number) => {
    await page.setViewportSize({ width, height: 800 });
    await driveHolding(page, { formatVersion: 7, cats: [CAT_B] });
    await page.goto('./');
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    await page.getByRole('article', { name: 'Cat B' }).getByRole('button', { name: 'Edit' }).click();
    await page.getByRole('textbox', { name: 'Daily grams of Digestive Care' }).fill('41');
    await expect(page.getByRole('region', { name: 'Unsaved changes' })).toBeVisible();
};

test('at 320 px no picker of the settings screen is wider than its line, and a name too long for it is cut', async ({
    page,
}) => {
    await catBSettingsWithAChange(page, 320);
    const pickers = await page.getByRole('combobox').all();
    // "+ Add pellets", "+ Add wet food", and a Serving time picker and a guide column picker for each food.
    expect(pickers).toHaveLength(6);

    for (const picker of pickers) {
        const box = await boxOf(picker);
        const line = await boxOf(picker.locator('xpath=..'));
        expect(box.left).toBeGreaterThanOrEqual(line.left);
        expect(box.right).toBeLessThanOrEqual(line.right);
        // A closed picker shows its name on one line: the "…" is the only sign that it was cut.
        expect(await picker.evaluate((element) => getComputedStyle(element).textOverflow)).toBe('ellipsis');
    }
    const longest = page.getByRole('combobox', { name: 'Add wet food' }).getByRole('option').last();
    await expect(longest).toHaveText('Satiety Support Weight Management Thin Slices in Gravy');
});

const expectInsideScreen = async (page: Page, locator: Locator) => {
    const box = await boxOf(locator);
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
};

// The daily grams field, the percent field and the remove button of Cat B's pellet food, and its name with its
// calories.
const pelletsLineOf = (page: Page) => {
    const pellets = page.getByRole('group', { name: 'Digestive Care', exact: true });
    return {
        pellets,
        name: pellets.getByText(/^Digestive Care/),
        fields: [
            pellets.getByRole('textbox', { name: 'Daily grams of Digestive Care' }),
            pellets.getByRole('textbox', { name: 'Percent of target of Digestive Care' }),
            pellets.getByRole('button', { name: 'Remove Digestive Care' }),
        ],
    };
};

test("at 320 px a pellet food's fields sit on a line under its name, kept to the right", async ({ page }) => {
    await catBSettingsWithAChange(page, 320);
    const { pellets, name, fields } = pelletsLineOf(page);
    const nameBox = await boxOf(name);

    for (const field of fields) {
        expect((await boxOf(field)).top).toBeGreaterThanOrEqual(nameBox.bottom);
        await expectInsideScreen(page, field);
    }
    const remove = await boxOf(fields[2]);
    expect(remove.right).toBeCloseTo((await boxOf(pellets)).right, 0);
});

test("at 390 px a pellet food's fields stay on its name's line", async ({ page }) => {
    await catBSettingsWithAChange(page, 390);
    const { name, fields } = pelletsLineOf(page);
    const nameBox = await boxOf(name);

    for (const field of fields) {
        expect((await boxOf(field)).top).toBeLessThan(nameBox.bottom);
    }
});
