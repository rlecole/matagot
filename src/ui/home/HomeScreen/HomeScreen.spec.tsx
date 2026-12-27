import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { HomeScreen } from './HomeScreen';

const CATALOG = [aFood({ id: 'pellets', name: 'Some Pellets' })];
const PELLETS = [{ foodId: 'pellets', share: 100 }];

describe('HomeScreen', () => {
    it("draws one card per Cat, and a Cat whose food no longer fits leaves the others' Rations drawn", () => {
        const cats = [
            aCat({ id: 'fits', name: 'Fits', pellets: PELLETS }),
            aCat({ id: 'no-longer-fits', name: 'No longer fits', referenceWeightLb: 13, pellets: PELLETS }),
        ];

        render(
            <HomeScreen
                today={new Date(2026, 0, 5)}
                signInBy={new Date(2026, 6, 5)}
                cats={cats}
                catalog={CATALOG}
                onEdit={vi.fn()}
            />,
        );

        const fits = screen.getByRole('article', { name: 'Fits' });
        const noLongerFits = screen.getByRole('article', { name: 'No longer fits' });
        expect(within(fits).getAllByRole('region')).toHaveLength(2);
        expect(within(fits).queryByRole('alert')).toBeNull();
        expect(within(noLongerFits).getByRole('alert').textContent).toMatch(/Some Pellets/);
        expect(within(noLongerFits).queryByRole('region')).toBeNull();
    });

    it('gives the circles of two cards different colours', () => {
        const cats = [aCat({ id: 'first', name: 'First' }), aCat({ id: 'second', name: 'Second' })];

        render(
            <HomeScreen
                today={new Date(2026, 0, 5)}
                signInBy={new Date(2026, 6, 5)}
                cats={cats}
                catalog={CATALOG}
                onEdit={vi.fn()}
            />,
        );

        const [first, second] = screen.getAllByTestId('initial').map(({ style }) => style.background);
        expect(first).toBeTruthy();
        expect(second).toBeTruthy();
        expect(first).not.toBe(second);
    });
});
