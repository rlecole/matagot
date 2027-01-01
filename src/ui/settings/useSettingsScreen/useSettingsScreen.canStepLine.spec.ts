import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Cat } from '@/domain/cat/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { useSettingsScreen } from './useSettingsScreen';

const CATALOG = [aFood({ id: 'pellets' }), aFood({ id: 'wet', kind: 'wet' })];

describe('useSettingsScreen, the line saying a Can step moves the Pellets', () => {
    it('shows it once a first pellet food is added, and hides it once the last Wet food is removed', () => {
        const onChange = vi.fn<(cat: Cat) => void>();
        const { result, rerender } = renderHook(
            ({ cat }: { cat: Cat }) => useSettingsScreen(cat, CATALOG, onChange, vi.fn()),
            { initialProps: { cat: aCat({ wetFoods: [aWetFood({ foodId: 'wet' })] }) } },
        );
        expect(result.current.wetFoodGroup.isCanStepLineShown).toBe(false);

        result.current.pelletsGroup.onAddPellets('pellets');
        const [[added]] = onChange.mock.calls;
        rerender({ cat: added });
        expect(result.current.wetFoodGroup.isCanStepLineShown).toBe(true);

        result.current.wetFoodGroup.onRemoveWetFood('wet');
        const [, [removed]] = onChange.mock.calls;
        rerender({ cat: removed });
        expect(result.current.wetFoodGroup.isCanStepLineShown).toBe(false);
    });
});
