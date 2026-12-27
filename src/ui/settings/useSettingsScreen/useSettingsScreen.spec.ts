import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { useSettingsScreen } from './useSettingsScreen';

const CATALOG = [
    aFood({
        id: 'pellets',
        name: 'Some Pellets',
        guide: {
            columns: 'activity',
            rows: [
                { lb: 11, grams: { low: 50, normal: 62 } },
                { lb: 13, grams: { low: 55 } },
            ],
        },
    }),
    aFood({ id: 'other-pellets', name: 'Other Pellets' }),
    aFood({ id: 'heavy-pellets', guide: { columns: 'activity', rows: [{ lb: 13, grams: { low: 60 } }] } }),
    aFood({ id: 'wet', name: 'Some Wet Food', kind: 'wet' }),
    aFood({
        id: 'named-wet',
        name: 'Named Wet Food',
        kind: 'wet',
        guide: {
            columns: ['Weight Loss', 'Post Weight-loss Maintenance'],
            rows: [{ lb: 11, grams: { 'Weight Loss': 215, 'Post Weight-loss Maintenance': 225 } }],
        },
    }),
    aFood({ id: 'heavy-wet', kind: 'wet', guide: { columns: 'activity', rows: [{ lb: 13, grams: { low: 200 } }] } }),
];
const PELLETS = [{ foodId: 'pellets', share: 100 }];
const TWO_PELLETS = [
    { foodId: 'pellets', share: 70 },
    { foodId: 'other-pellets', share: 30 },
];

const WET = { foodId: 'wet', morningQuarterCans: 1, eveningQuarterCans: 2 };
const NAMED_WET = { foodId: 'named-wet', column: 'Weight Loss', morningQuarterCans: 0, eveningQuarterCans: 4 };

const settingsOf = (cat: Cat, onChange: (cat: Cat) => void = vi.fn()) =>
    renderHook(() => useSettingsScreen(cat, CATALOG, onChange)).result.current;

describe('useSettingsScreen', () => {
    it("offers only the Reference weights and Activity levels every one of the Cat's foods publishes", () => {
        const { referenceWeights, activityLevels } = settingsOf(aCat({ referenceWeightLb: 11, pellets: PELLETS }));

        expect(referenceWeights).toEqual([11, 13]);
        expect(activityLevels).toEqual(['low', 'normal']);
    });

    it('also offers the values the Cat has when they no longer fit, so the screen shows them', () => {
        const { referenceWeights, activityLevels } = settingsOf(
            aCat({ referenceWeightLb: 9, activityLevel: 'normal', pellets: PELLETS }),
        );

        expect(referenceWeights).toEqual([9, 11]);
        expect(activityLevels).toEqual(['normal']);
    });

    it('offers only the values the Cat has when one of its foods left the Food catalog', () => {
        const { referenceWeights, activityLevels } = settingsOf(
            aCat({ referenceWeightLb: 11, activityLevel: 'low', pellets: [{ foodId: 'gone', share: 100 }] }),
        );

        expect(referenceWeights).toEqual([11]);
        expect(activityLevels).toEqual(['low']);
    });

    it('opens at the top of the page when a Cat opens, not when the open Cat changes', () => {
        const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
        const catA = aCat({ id: 'cat-a', portionSize: 80, pellets: PELLETS });
        const { rerender } = renderHook(({ cat }) => useSettingsScreen(cat, CATALOG, vi.fn()), {
            initialProps: { cat: catA },
        });
        expect(scrollTo.mock.calls).toEqual([[0, 0]]);

        rerender({ cat: { ...catA, portionSize: 81 } });
        expect(scrollTo).toHaveBeenCalledOnce();

        rerender({ cat: aCat({ id: 'cat-b', pellets: PELLETS }) });
        expect(scrollTo.mock.calls).toEqual([
            [0, 0],
            [0, 0],
        ]);
    });

    it("heads the screen with the Cat's name, or Unnamed when the name is empty", () => {
        expect(settingsOf(aCat({ name: 'Cat A' })).heading).toBe('Cat A');
        expect(settingsOf(aCat({ name: '' })).heading).toBe('Unnamed');
        expect(settingsOf(aCat({ name: '  ' })).heading).toBe('Unnamed');
    });

    it('steps the Portion size in the direction given', () => {
        const cat = aCat({ portionSize: 80, pellets: PELLETS });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleStepPortionSize('down');
        settings.handleStepPortionSize('up');

        expect(onChange.mock.calls).toEqual([[{ ...cat, portionSize: 79 }], [{ ...cat, portionSize: 81 }]]);
    });

    it('changes the Cat to the name, Reference weight or Activity level picked', () => {
        const cat = aCat({ name: 'Cat A', referenceWeightLb: 11, activityLevel: 'low', pellets: PELLETS });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleRename('Renamed');
        settings.handleChooseReferenceWeight('13');
        settings.handleChooseActivityLevel('normal');

        expect(onChange.mock.calls).toEqual([
            [{ ...cat, name: 'Renamed' }],
            [{ ...cat, referenceWeightLb: 13 }],
            [{ ...cat, activityLevel: 'normal' }],
        ]);
    });

    it('leaves the Cat as it is when the Activity level picked is not one', () => {
        const onChange = vi.fn();

        settingsOf(aCat({ pellets: PELLETS }), onChange).handleChooseActivityLevel('medium');

        expect(onChange).not.toHaveBeenCalled();
    });

    it("lists the Cat's pellet foods, each by name with what its Share shows", () => {
        expect(settingsOf(aCat({ pellets: PELLETS })).pellets).toEqual([
            { foodId: 'pellets', name: 'Some Pellets', share: 100, shown: 'none' },
        ]);
    });

    it('offers to add only the pellet foods with a Program for this Cat that it does not eat yet', () => {
        const { pelletsToAdd } = settingsOf(aCat({ referenceWeightLb: 11, pellets: PELLETS }));

        expect(pelletsToAdd.map(({ id }) => id)).toEqual(['other-pellets']);
    });

    it('adds the pellet food picked, and changes nothing when it is not offered', () => {
        const cat = aCat({ pellets: [] });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleAddPellets('heavy-pellets');
        settings.handleAddPellets('other-pellets');

        expect(onChange.mock.calls).toEqual([[{ ...cat, pellets: [{ foodId: 'other-pellets', share: 100 }] }]]);
    });

    it('removes the pellet food asked, keeping the Morning share when it was the last', () => {
        const onChange = vi.fn();
        const cat = aCat({ morningShare: 35, pellets: PELLETS });

        settingsOf(cat, onChange).handleRemovePellets('pellets');

        expect(onChange.mock.calls).toEqual([[{ ...cat, pellets: [] }]]);
    });

    it('steps the Share of the pellet food asked by 5%, the last one taking the rest', () => {
        const cat = aCat({ pellets: TWO_PELLETS });
        const onChange = vi.fn();

        settingsOf(cat, onChange).handleStepShare('pellets', 'down');

        expect(onChange.mock.calls).toEqual([
            [
                {
                    ...cat,
                    pellets: [
                        { foodId: 'pellets', share: 65 },
                        { foodId: 'other-pellets', share: 35 },
                    ],
                },
            ],
        ]);
    });

    it('sets the Morning share the slider gives', () => {
        const cat = aCat({ morningShare: 60, pellets: PELLETS });
        const onChange = vi.fn();

        settingsOf(cat, onChange).handleSetMorningShare('25');

        expect(onChange.mock.calls).toEqual([[{ ...cat, morningShare: 25 }]]);
    });

    it("labels the slider's ends from the Cat's Morning share", () => {
        expect(settingsOf(aCat({ morningShare: 0 })).morningShareEnds).toEqual({ morning: 'none', evening: 'all' });
    });

    it('leaves the Cat as it is when the slider gives a value that is not a Morning share', () => {
        const onChange = vi.fn();

        settingsOf(aCat({ pellets: PELLETS }), onChange).handleSetMorningShare('33');

        expect(onChange).not.toHaveBeenCalled();
    });

    it("lists the Cat's Wet foods, each by name with its Cans and the guide's columns when not by activity", () => {
        expect(settingsOf(aCat({ wetFoods: [WET, NAMED_WET] })).wetFoods).toEqual([
            { ...WET, name: 'Some Wet Food' },
            { ...NAMED_WET, name: 'Named Wet Food', columns: ['Weight Loss', 'Post Weight-loss Maintenance'] },
        ]);
    });

    it('offers to add only the Wet foods with a Program for this Cat that it does not eat yet', () => {
        const { wetFoodsToAdd } = settingsOf(aCat({ referenceWeightLb: 11, wetFoods: [WET] }));

        expect(wetFoodsToAdd.map(({ id }) => id)).toEqual(['named-wet']);
    });

    it('adds the Wet food picked at no Can, with a column, and changes nothing when it is not offered', () => {
        const cat = aCat({ referenceWeightLb: 11, wetFoods: [WET] });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleAddWetFood('heavy-wet');
        settings.handleAddWetFood('named-wet');

        expect(onChange.mock.calls).toEqual([
            [
                {
                    ...cat,
                    wetFoods: [
                        WET,
                        { foodId: 'named-wet', column: 'Weight Loss', morningQuarterCans: 0, eveningQuarterCans: 0 },
                    ],
                },
            ],
        ]);
    });

    it('removes the Wet food asked', () => {
        const cat = aCat({ wetFoods: [WET, NAMED_WET] });
        const onChange = vi.fn();

        settingsOf(cat, onChange).handleRemoveWetFood('wet');

        expect(onChange.mock.calls).toEqual([[{ ...cat, wetFoods: [NAMED_WET] }]]);
    });

    it("sets the column picked, and changes nothing when it is not one of the guide's", () => {
        const cat = aCat({ wetFoods: [NAMED_WET] });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleChooseColumn('named-wet', 'Growth');
        settings.handleChooseColumn('named-wet', 'Post Weight-loss Maintenance');

        expect(onChange.mock.calls).toEqual([
            [{ ...cat, wetFoods: [{ ...NAMED_WET, column: 'Post Weight-loss Maintenance' }] }],
        ]);
    });

    it('steps the Cans of the Wet food asked at the Meal asked', () => {
        const cat = aCat({ wetFoods: [WET, NAMED_WET] });
        const onChange = vi.fn();

        settingsOf(cat, onChange).handleStepCans('named-wet', 'morning', 'up');

        expect(onChange.mock.calls).toEqual([[{ ...cat, wetFoods: [WET, { ...NAMED_WET, morningQuarterCans: 1 }] }]]);
    });
});
