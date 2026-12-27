import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { useTryOut } from './useTryOut';

const CAT_A = aCat({ id: 'cat-a', name: 'Cat A', portionSize: 80 });
const CAT_B = aCat({ id: 'cat-b', name: 'Cat B', portionSize: 108 });

const tryOut = () => renderHook(() => useTryOut([CAT_A, CAT_B]));

describe('useTryOut', () => {
    it('starts on the saved Settings, with nothing unsaved', () => {
        const { result } = tryOut();

        expect(result.current.cats).toEqual([CAT_A, CAT_B]);
        expect(result.current.isUnsaved).toBe(false);
    });

    it('replaces the changed Cat in place, and something is unsaved', () => {
        const { result } = tryOut();

        act(() => result.current.change({ ...CAT_A, portionSize: 81 }));

        expect(result.current.cats).toEqual([{ ...CAT_A, portionSize: 81 }, CAT_B]);
        expect(result.current.isUnsaved).toBe(true);
    });

    it('has nothing unsaved once a change is undone by hand', () => {
        const { result } = tryOut();

        act(() => result.current.change({ ...CAT_A, portionSize: 81 }));
        act(() => result.current.change({ ...CAT_A, portionSize: 80 }));

        expect(result.current.isUnsaved).toBe(false);
    });

    it('brings back the saved Settings on cancel', () => {
        const { result } = tryOut();

        act(() => result.current.change({ ...CAT_B, name: 'Renamed' }));
        act(() => result.current.cancel());

        expect(result.current.cats).toEqual([CAT_A, CAT_B]);
        expect(result.current.isUnsaved).toBe(false);
    });

    it('keeps the try-out as the saved Settings on save', () => {
        const { result } = tryOut();

        act(() => result.current.change({ ...CAT_B, name: 'Renamed' }));
        act(() => result.current.save());
        act(() => result.current.cancel());

        expect(result.current.cats).toEqual([CAT_A, { ...CAT_B, name: 'Renamed' }]);
        expect(result.current.isUnsaved).toBe(false);
    });
});
