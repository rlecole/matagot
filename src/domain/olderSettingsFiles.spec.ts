import { describe, expect, it } from 'vitest';
import type { Cat } from './cat';
import { parseFoodCatalog } from './foodCatalog';
import shippedCatalog from './foodCatalogFile.json';
import { mealsServed } from './mealsServed';
import { aSettingsFile } from './mocks/aSettingsFile';
import { workedCatA, workedCatB } from './mocks/workedCats';
import type { ServedAtMeal } from './servedAt';
import { parseSettingsFile } from './parseSettingsFile';
import { savedSettingsOf } from './savedSettings';
import type { SettingsFile } from './settingsFile';
import format1 from './olderSettingsFiles/format-1.json';
import shownByFormat1 from './olderSettingsFiles/format-1.shown.json';
import format2 from './olderSettingsFiles/format-2.json';
import shownByFormat2 from './olderSettingsFiles/format-2.shown.json';
import format3 from './olderSettingsFiles/format-3.json';
import shownByFormat3 from './olderSettingsFiles/format-3.shown.json';
import format4 from './olderSettingsFiles/format-4.json';
import shownByFormat4 from './olderSettingsFiles/format-4.shown.json';
import format5 from './olderSettingsFiles/format-5.json';
import shownByFormat5 from './olderSettingsFiles/format-5.shown.json';
import format6 from './olderSettingsFiles/format-6.json';
import shownByFormat6 from './olderSettingsFiles/format-6.shown.json';

const CATALOG = parseFoodCatalog(shippedCatalog);

interface ShownMeal {
    readonly pellets: readonly { readonly foodId: string; readonly grams: number }[];
    readonly wetFoods: readonly { readonly foodId: string; readonly quarterCans: number }[];
}

// A Cat's daily amounts and Meals, as the page showed them.
interface ShownCat {
    readonly id: string;
    readonly name: string;
    readonly pellets: readonly { readonly foodId: string; readonly dailyGrams: number }[];
    readonly wetFoods: readonly { readonly foodId: string; readonly dailyQuarterCans: number }[];
    readonly morning: ShownMeal;
    readonly evening: ShownMeal;
}

interface KeptFile {
    readonly format: number;
    readonly file: unknown;
    readonly shown: readonly ShownCat[];
    readonly moves: Moves;
}

// The grams a spec moves each pellet food of a Cat by, at each Meal, when its file opens.
type Moves = Readonly<Record<string, { readonly morning: number; readonly evening: number }>>;

// Spec 49 makes the Morning share one of the whole day, to the nearest 5%, in the formats after 4: Cat B's Meals move
// by one gram, 31 g and 21 g becoming 30 g and 22 g, its daily grams unchanged.
const MOVED_BY_THE_WHOLE_DAY_SHARE: Moves = { 'cat-b': { morning: -1, evening: 1 } };

// Each file was written by the page's code of its format, and kept with what that code showed for each Cat.
const KEPT: readonly KeptFile[] = [
    { format: 1, file: format1, shown: shownByFormat1, moves: MOVED_BY_THE_WHOLE_DAY_SHARE },
    { format: 2, file: format2, shown: shownByFormat2, moves: MOVED_BY_THE_WHOLE_DAY_SHARE },
    { format: 3, file: format3, shown: shownByFormat3, moves: MOVED_BY_THE_WHOLE_DAY_SHARE },
    { format: 4, file: format4, shown: shownByFormat4, moves: MOVED_BY_THE_WHOLE_DAY_SHARE },
    { format: 5, file: format5, shown: shownByFormat5, moves: {} },
    { format: 6, file: format6, shown: shownByFormat6, moves: {} },
];

const opened = (file: unknown) =>
    savedSettingsOf(
        {
            kind: 'found',
            settingsFile: parseSettingsFile(file),
            revision: 'revision-1',
            isOneOfSeveral: false,
            modifiedAt: new Date('2026-12-01'),
        },
        CATALOG,
    ).settingsFile;

// The store writes the Settings file as JSON text.
const savedAndOpened = (settingsFile: SettingsFile): SettingsFile => opened(JSON.parse(JSON.stringify(settingsFile)));

const mealOf = ({ pellets, wetFoods }: ServedAtMeal): ShownMeal => ({
    pellets: pellets.map(({ food, grams }) => ({ foodId: food.id, grams })),
    wetFoods: wetFoods.map(({ food, quarterCans }) => ({ foodId: food.id, quarterCans })),
});

const shownNow = (cat: Cat) => {
    const meals = mealsServed(cat, CATALOG);
    return {
        id: cat.id,
        name: cat.name,
        pellets: cat.pellets.map(({ foodId, dailyGrams }) => ({ foodId, dailyGrams })),
        wetFoods: cat.wetFoods.map(({ foodId, dailyQuarterCans }) => ({ foodId, dailyQuarterCans })),
        ...(meals.kind === 'served' ? { morning: mealOf(meals.morning), evening: mealOf(meals.evening) } : { meals }),
    };
};

const movedBy = (shown: readonly ShownCat[], moves: Moves): readonly ShownCat[] =>
    shown.map((cat) => {
        const move = moves[cat.id];
        if (move === undefined) {
            return cat;
        }
        const moved = (meal: ShownMeal, grams: number): ShownMeal => ({
            ...meal,
            pellets: meal.pellets.map((pellets) => ({ ...pellets, grams: pellets.grams + grams })),
        });
        return { ...cat, morning: moved(cat.morning, move.morning), evening: moved(cat.evening, move.evening) };
    });

describe('a Settings file of an older format', () => {
    it.each(KEPT)(
        "opens the file of the format $format with each Cat's daily amounts and Meals, as its specs move them",
        ({ file, shown, moves }) => {
            expect(opened(file).cats.map(shownNow)).toEqual(movedBy(shown, moves));
        },
    );

    it.each(KEPT)(
        'gives back the same Settings once the file of the format $format is saved and opened again',
        ({ file }) => {
            const settingsFile = opened(file);

            expect(savedAndOpened(settingsFile)).toEqual(settingsFile);
        },
    );
});

describe('a Settings file of the current format', () => {
    it('gives back the same Settings once saved and opened again', () => {
        const settingsFile = aSettingsFile({
            cats: [
                workedCatA({
                    pellets: [{ foodId: 'digestive-care', column: 'low', dailyGrams: 30, servingTime: 'morning' }],
                }),
                workedCatB({ calorieTarget: 222, measuredWeightLb: 12.8 }),
            ],
        });

        expect(savedAndOpened(settingsFile)).toEqual(settingsFile);
    });
});
