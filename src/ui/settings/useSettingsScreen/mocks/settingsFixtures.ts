import { renderHook } from '@testing-library/react';
import { vi } from 'vitest';
import type { Cat } from '@/domain/cat/cat';
import { aFood } from '@/domain/mocks/aFood';
import { aPellets } from '@/domain/mocks/aPellets';
import { useSettingsScreen } from '../useSettingsScreen';

export const CATALOG = [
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
export const PELLETS = [aPellets({ foodId: 'pellets', column: 'low', dailyGrams: 50 })];

export const settingsOf = (cat: Cat, onChange: (cat: Cat) => void = vi.fn()) =>
    renderHook(() => useSettingsScreen(cat, CATALOG, onChange, vi.fn())).result.current;
