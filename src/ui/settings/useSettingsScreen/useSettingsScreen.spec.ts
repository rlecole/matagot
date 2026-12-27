import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { useSettingsScreen } from './useSettingsScreen';

const CATALOG = [
    aFood({
        id: 'pellets',
        guide: {
            columns: 'activity',
            rows: [
                { lb: 11, grams: { low: 50, normal: 62 } },
                { lb: 13, grams: { low: 55 } },
            ],
        },
    }),
];
const PELLETS = [{ foodId: 'pellets', share: 100 }];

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

    it('gives what each Meal serves, for the tiles', () => {
        const { meals } = settingsOf(aCat({ portionSize: 100, morningShare: 50, pellets: PELLETS }));

        expect(meals).toMatchObject({
            kind: 'served',
            morning: { pellets: [{ grams: 25 }] },
            evening: { pellets: [{ grams: 25 }] },
        });
    });

    it('names the food with no Program instead of serving the Meals', () => {
        expect(settingsOf(aCat({ referenceWeightLb: 9, pellets: PELLETS })).meals).toEqual({
            kind: 'no-program',
            foodName: 'A food',
        });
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
});
