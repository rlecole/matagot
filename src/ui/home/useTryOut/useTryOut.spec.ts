import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { useTryOut } from './useTryOut';

const eatingCans = (id: string, eveningQuarterCans: number): Cat =>
    aCat({ id, wetFoods: [{ foodId: 'wet-food', morningQuarterCans: 0, eveningQuarterCans }] });
const SAVED = aSettingsFile({ cats: [eatingCans('cat-a', 2), eatingCans('cat-b', 2)] });

const renderTryOut = () => renderHook(() => useTryOut({ settingsFile: SAVED, revision: undefined }));

describe('useTryOut', () => {
    it("shows a step of one Cat's Cans at once, on that Cat only", () => {
        const { result } = renderTryOut();

        act(() => result.current.handleStepCans('cat-b', 'wet-food', 'evening', 'up'));

        expect(result.current.settingsFile).toEqual(
            aSettingsFile({ cats: [eatingCans('cat-a', 2), eatingCans('cat-b', 3)] }),
        );
    });
});
