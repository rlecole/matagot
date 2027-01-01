import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Cat } from '@/domain/cat/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aPellets } from '@/domain/mocks/aPellets';
import type { Meal } from '@/domain/ration/servingTime';
import { useSettingsScreen } from './useSettingsScreen';

const CATALOG = [aFood({ id: 'pellets' })];

describe('useSettingsScreen, the Meal tiles', () => {
    it('follows a Serving time picked for a pellet food at once', () => {
        const onChange = vi.fn<(cat: Cat) => void>();
        const { result, rerender } = renderHook(
            ({ cat }: { cat: Cat }) => useSettingsScreen(cat, CATALOG, onChange, vi.fn()),
            { initialProps: { cat: aCat({ pellets: [aPellets({ foodId: 'pellets', dailyGrams: 50 })] }) } },
        );
        const pelletsAt = (meal: Meal) => {
            const { meals } = result.current;
            return meals.kind === 'served' ? meals[meal].pellets.map(({ food, grams }) => [food.id, grams]) : [];
        };

        result.current.pelletsGroup.onChooseServingTime('pellets', 'evening');
        const [[picked]] = onChange.mock.calls;
        rerender({ cat: picked });

        expect(pelletsAt('morning')).toEqual([]);
        expect(pelletsAt('evening')).toEqual([['pellets', 50]]);
    });
});
