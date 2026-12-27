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

    it('changes the Cat by one step of Portion size, a name, a Reference weight or an Activity level', () => {
        const cat = aCat({ portionSize: 80, pellets: PELLETS });
        const onChange = vi.fn();
        const settings = settingsOf(cat, onChange);

        settings.handleStepPortionSize('up');
        settings.handleRename('Renamed');
        settings.handleChooseReferenceWeight('13');
        settings.handleChooseActivityLevel('normal');

        expect(onChange.mock.calls).toEqual([
            [{ ...cat, portionSize: 81 }],
            [{ ...cat, name: 'Renamed' }],
            [{ ...cat, referenceWeightLb: 13 }],
            [{ ...cat, activityLevel: 'normal' }],
        ]);
    });
});
