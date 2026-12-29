import { expect, type Locator, type Page, test } from '@playwright/test';
import { driveHolding, standInGoogle } from './standIns';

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

test.beforeEach(async ({ page }) => {
    await standInGoogle(page);
});

const boxOf = async (locator: Locator) => {
    const box = await locator.boundingBox();
    if (box === null) {
        throw new Error('The element is not shown.');
    }
    return { left: box.x, right: box.x + box.width, top: box.y, bottom: box.y + box.height };
};

// The Owner on Cat B's settings screen, in a Try-out.
const catBSettingsInATryOut = async (page: Page, width: number) => {
    await page.setViewportSize({ width, height: 800 });
    await driveHolding(page, { formatVersion: 7, cats: [CAT_B] });
    await page.goto('./');
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    await page.getByRole('article', { name: 'Cat B' }).getByRole('button', { name: 'Edit' }).click();
    await page.getByRole('textbox', { name: 'Daily grams of Digestive Care' }).fill('41');
    await expect(page.getByRole('region', { name: 'Unsaved changes' })).toBeVisible();
};

test('at 320 px no picker of the settings screen is wider than its line, and the longest name is offered', async ({
    page,
}) => {
    await catBSettingsInATryOut(page, 320);
    const pickers = await page.getByRole('combobox').all();
    // "+ Add pellets", "+ Add wet food", and a Serving time picker and a guide column picker for each food.
    expect(pickers).toHaveLength(6);

    for (const picker of pickers) {
        const box = await boxOf(picker);
        const line = await boxOf(picker.locator('xpath=..'));
        expect(box.left).toBeGreaterThanOrEqual(line.left);
        expect(box.right).toBeLessThanOrEqual(line.right);
    }
    const longest = page.getByRole('combobox', { name: 'Add wet food' }).getByRole('option').last();
    await expect(longest).toHaveText('Satiety Support Weight Management Thin Slices in Gravy');
});

// The closed picker drawn with its name cut short, without the "…". Chromium redraws a picker's name only once the
// picker is laid out again.
const clippedPictureOf = async (picker: Locator) => {
    await picker.evaluate((element) => {
        element.style.textOverflow = 'clip';
        element.style.display = 'none';
        void element.getBoundingClientRect();
        element.style.display = '';
    });
    return picker.screenshot();
};

test('at 320 px a closed picker holding a name too long for it cuts the name with "…"', async ({ page }) => {
    await catBSettingsInATryOut(page, 320);
    const pickers = await page.getByRole('combobox').all();
    expect(pickers).toHaveLength(6);

    for (const picker of pickers) {
        // No picker shows a food's name once closed: choosing one adds it at once and empties the picker.
        await picker.evaluate((element: HTMLSelectElement) => {
            const shown = element.options[element.selectedIndex];
            shown.text = 'Satiety Support Weight Management Thin Slices in Gravy';
        });
        const picture = await picker.screenshot();
        // Pictures that differ mean the name is longer than the picker's room and the "…" replaces its end.
        expect(picture.equals(await clippedPictureOf(picker))).toBe(false);
    }
});

const expectInsideScreen = async (page: Page, locator: Locator) => {
    const box = await boxOf(locator);
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
};

// How far the page reaches sideways: wider than the screen, it scrolls.
const pageWidthOf = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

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
    await catBSettingsInATryOut(page, 320);
    const { pellets, name, fields } = pelletsLineOf(page);
    const nameBox = await boxOf(name);

    for (const field of fields) {
        expect((await boxOf(field)).top).toBeGreaterThanOrEqual(nameBox.bottom);
        await expectInsideScreen(page, field);
    }
    const remove = await boxOf(fields[2]);
    expect(remove.right).toBeCloseTo((await boxOf(pellets)).right, 0);
});

test("at 320 px a word of a pellet food's name wider than its room breaks", async ({ page }) => {
    await catBSettingsInATryOut(page, 320);
    const { pellets, name } = pelletsLineOf(page);
    // No food of the catalog has a word this long: the name's first text is replaced by one.
    const { scrollWidth, clientWidth } = await name.evaluate((element) => {
        const text = element.firstChild;
        if (text !== null) {
            text.textContent = 'Digestivecaresatietysupportweightmanagement';
        }
        return { scrollWidth: element.scrollWidth, clientWidth: element.clientWidth };
    });
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    await expectInsideScreen(page, pellets.getByText(/^Digestivecaresatiety/));
    expect(await pageWidthOf(page)).toBeLessThanOrEqual(320);
});

test("at 390 px a pellet food's fields stay on its name's line", async ({ page }) => {
    await catBSettingsInATryOut(page, 390);
    const { name, fields } = pelletsLineOf(page);
    const nameBox = await boxOf(name);

    for (const field of fields) {
        expect((await boxOf(field)).top).toBeLessThan(nameBox.bottom);
    }
});

const PHONE_WIDTHS = [320, 390] as const;

for (const width of PHONE_WIDTHS) {
    test(`at ${width} px the settings screen does not scroll sideways and its Unsaved changes bar fits`, async ({
        page,
    }) => {
        await catBSettingsInATryOut(page, width);

        expect(await pageWidthOf(page)).toBeLessThanOrEqual(width);
        const bar = page.getByRole('region', { name: 'Unsaved changes' });
        await expectInsideScreen(page, bar);
        await expectInsideScreen(page, bar.getByRole('button', { name: 'Save' }));
        await expectInsideScreen(page, bar.getByRole('button', { name: 'Cancel' }));
    });
}

test('at 320 px the home screen in a Try-out does not scroll sideways', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await driveHolding(page, { formatVersion: 7, cats: [CAT_B] });
    await page.goto('./');
    await page.getByRole('button', { name: 'Sign in with Google' }).click();
    await page.getByRole('article', { name: 'Cat B' }).getByRole('button', { name: 'More a day' }).click();
    await expect(page.getByRole('region', { name: 'Unsaved changes' })).toBeVisible();

    expect(await pageWidthOf(page)).toBeLessThanOrEqual(320);
});
