import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Cat } from '@/domain/cat/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aPellets } from '@/domain/mocks/aPellets';
import { useSettingsScreen } from './useSettingsScreen';

const CATALOG = [
    aFood({
        id: 'pellets',
        name: 'Some Pellets',
        guide: {
            columns: 'activity',
            rows: [
                { lb: 11, grams: { low: 50, normal: 62 } },
                { lb: 13, grams: { low: 55, normal: 68 } },
            ],
        },
    }),
    aFood({ id: 'other-pellets', name: 'Other Pellets' }),
    aFood({ id: 'unguided-pellets', guide: undefined }),
    aFood({ id: 'wet', name: 'Some Wet Food', kind: 'wet' }),
];
const PELLETS = [aPellets({ foodId: 'pellets', column: 'low', dailyGrams: 50 })];
const TWO_PELLETS = [
    aPellets({ foodId: 'pellets', dailyGrams: 26 }),
    aPellets({ foodId: 'other-pellets', dailyGrams: 24 }),
];

const settingsOf = (cat: Cat, onChange: (cat: Cat) => void = vi.fn()) =>
    renderHook(() => useSettingsScreen(cat, CATALOG, onChange, vi.fn())).result.current;

describe('useSettingsScreen, the Pellets group', () => {
    it("lists the Cat's pellet foods, each by name with its daily grams", () => {
        expect(settingsOf(aCat({ pellets: PELLETS })).pelletsGroup.pellets).toEqual([
            {
                foodId: 'pellets',
                name: 'Some Pellets',
                dailyGrams: 50,
                servingTime: 'both',
                column: 'low',
                columnChoices: [
                    { column: 'low', label: 'low activity' },
                    { column: 'normal', label: 'normal activity' },
                ],
            },
        ]);
    });

    it('gives the Pellets group the calories for the day and the Guide calories of each food', () => {
        // 50 g a day at 1000 kcal per kg; the guide gives 50 g at 11 lb for low activity.
        const { pelletsGroup } = settingsOf(aCat({ measuredWeightLb: 11, pellets: PELLETS }));

        expect(pelletsGroup.foodsCalories).toEqual([{ foodId: 'pellets', kcal: 50 }]);
        expect(pelletsGroup.guideCalories).toEqual([{ foodId: 'pellets', kcal: 50, isEstimate: false }]);
    });

    it('offers to add every pellet food the Cat does not eat yet', () => {
        const { pelletsToAdd } = settingsOf(aCat({ pellets: PELLETS })).pelletsGroup;

        expect(pelletsToAdd.map(({ id }) => id)).toEqual(['other-pellets', 'unguided-pellets']);
    });

    it('offers no pellet food to add when one of its foods left the Food catalog', () => {
        const { pelletsToAdd } = settingsOf(aCat({ pellets: [{ foodId: 'gone', dailyGrams: 50 }] })).pelletsGroup;

        expect(pelletsToAdd).toEqual([]);
    });

    it('adds the pellet food picked, and changes nothing when it is not offered', () => {
        const cat = aCat({ pellets: [] });
        const onChange = vi.fn();
        const { pelletsGroup } = settingsOf(cat, onChange);

        pelletsGroup.onAddPellets('wet');
        pelletsGroup.onAddPellets('other-pellets');

        expect(onChange.mock.calls).toEqual([
            [{ ...cat, pellets: [aPellets({ foodId: 'other-pellets', column: 'low', dailyGrams: 0 })] }],
        ]);
    });

    it('removes the pellet food asked, keeping the Morning share when it was the last', () => {
        const onChange = vi.fn();
        const cat = aCat({ morningShare: 35, pellets: PELLETS });

        settingsOf(cat, onChange).pelletsGroup.onRemovePellets('pellets');

        expect(onChange.mock.calls).toEqual([[{ ...cat, pellets: [] }]]);
    });

    it("sets the daily grams typed for the pellet food asked, and leaves the Cat as it is when they're refused", () => {
        const cat = aCat({ pellets: TWO_PELLETS });
        const onChange = vi.fn();
        const { pelletsGroup } = settingsOf(cat, onChange);

        pelletsGroup.onSetDailyGrams('other-pellets', '30');
        pelletsGroup.onSetDailyGrams('other-pellets', '3.5');

        expect(onChange.mock.calls).toEqual([
            [
                {
                    ...cat,
                    pellets: [
                        aPellets({ foodId: 'pellets', dailyGrams: 26 }),
                        aPellets({ foodId: 'other-pellets', dailyGrams: 30 }),
                    ],
                },
            ],
        ]);
    });

    it('sets the daily grams of the percent of target typed, and leaves the Cat as it is when it is refused', () => {
        // Every food is 1000 kcal/kg: 40% of 200 kcal is 80 g.
        const cat = aCat({ calorieTarget: 200, pellets: PELLETS });
        const onChange = vi.fn();
        const { pelletsGroup } = settingsOf(cat, onChange);

        pelletsGroup.onSetPercentOfTarget('pellets', '40');
        pelletsGroup.onSetPercentOfTarget('pellets', '4.5');

        expect(onChange.mock.calls).toEqual([
            [{ ...cat, pellets: [aPellets({ foodId: 'pellets', column: 'low', dailyGrams: 80 })] }],
        ]);
    });

    it('sets the column picked for a pellet food, and changes nothing for one not offered', () => {
        const cat = aCat({ pellets: PELLETS });
        const onChange = vi.fn();
        const { pelletsGroup } = settingsOf(cat, onChange);

        pelletsGroup.onChooseColumn('pellets', 'normal');
        pelletsGroup.onChooseColumn('pellets', 'high');

        expect(onChange.mock.calls).toEqual([[{ ...cat, pellets: [{ ...PELLETS[0], column: 'normal' }] }]]);
    });

    it('sets the Serving time picked for a pellet food, and changes nothing when the value is not one', () => {
        const cat = aCat({ pellets: TWO_PELLETS });
        const onChange = vi.fn();
        const { pelletsGroup } = settingsOf(cat, onChange);

        pelletsGroup.onChooseServingTime('pellets', 'evening');
        pelletsGroup.onChooseServingTime('pellets', 'noon');

        expect(onChange.mock.calls).toEqual([
            [{ ...cat, pellets: [{ ...TWO_PELLETS[0], servingTime: 'evening' }, TWO_PELLETS[1]] }],
        ]);
    });
});
