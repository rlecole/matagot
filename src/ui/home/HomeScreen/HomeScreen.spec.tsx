import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aSettingsFile } from '@/domain/mocks/aSettingsFile';
import { inMemorySettingsStore } from '@/use-cases/settings/mocks/inMemorySettingsStore';
import { HomeScreen } from './HomeScreen';

// One quarter-Can of the Wet food makes 25% of its Program at 11 lb, low activity.
const CATALOG = [
    aFood({ id: 'pellets', name: 'Some Pellets' }),
    aFood({
        id: 'wet-food',
        name: 'Some Wet Food',
        kind: 'wet',
        canGrams: 85,
        guide: { columns: 'activity', rows: [{ lb: 11, grams: { low: 85 } }] },
    }),
];
const PELLETS = [{ foodId: 'pellets', share: 100 }];

const renderHome = (cats: readonly Cat[]) =>
    render(
        <HomeScreen
            today={new Date(2026, 0, 5)}
            signInBy={new Date(2026, 6, 5)}
            store={inMemorySettingsStore()}
            opened={{ settingsFile: aSettingsFile({ cats }), revision: undefined }}
            catalog={CATALOG}
        />,
    );

describe('HomeScreen', () => {
    it("draws one card per Cat, and a Cat whose food no longer fits leaves the others' Rations drawn", () => {
        renderHome([
            aCat({ id: 'fits', name: 'Fits', pellets: PELLETS }),
            aCat({ id: 'no-longer-fits', name: 'No longer fits', referenceWeightLb: 13, pellets: PELLETS }),
        ]);

        const fits = screen.getByRole('article', { name: 'Fits' });
        const noLongerFits = screen.getByRole('article', { name: 'No longer fits' });
        expect(within(fits).getAllByRole('region')).toHaveLength(2);
        expect(within(fits).queryByRole('alert')).toBeNull();
        expect(within(noLongerFits).getByRole('alert').textContent).toMatch(/Some Pellets/);
        expect(within(noLongerFits).queryByRole('region')).toBeNull();
    });

    it('gives the circles of two cards different colours', () => {
        renderHome([aCat({ id: 'first', name: 'First' }), aCat({ id: 'second', name: 'Second' })]);

        const [first, second] = screen.getAllByTestId('initial').map(({ style }) => style.background);
        expect(first).toBeTruthy();
        expect(second).toBeTruthy();
        expect(first).not.toBe(second);
    });

    it("redraws a Cat's tiles and line at once when one of its Cans is stepped", async () => {
        renderHome([
            aCat({
                id: 'stepped',
                name: 'Stepped',
                portionSize: 80,
                wetFoods: [{ foodId: 'wet-food', morningQuarterCans: 0, eveningQuarterCans: 1 }],
            }),
        ]);

        await userEvent.click(screen.getByRole('button', { name: 'More in the morning' }));

        const morning = within(screen.getByRole('region', { name: 'Morning' })).getByRole('listitem');
        expect(morning.textContent).toContain('a quarter of a can');
        expect(screen.getByRole('status').textContent).toMatch(/50%.*80%/);
    });

    it('shows the unsaved changes bar once there is a try-out', async () => {
        renderHome([aCat({ wetFoods: [{ foodId: 'wet-food', morningQuarterCans: 0, eveningQuarterCans: 1 }] })]);
        expect(screen.queryByRole('region', { name: 'Unsaved changes' })).toBeNull();

        await userEvent.click(screen.getByRole('button', { name: 'More in the morning' }));
        expect(screen.getByRole('region', { name: 'Unsaved changes' })).toBeDefined();
    });

    it('draws the saved Settings again on Cancel', async () => {
        renderHome([aCat({ wetFoods: [{ foodId: 'wet-food', morningQuarterCans: 0, eveningQuarterCans: 1 }] })]);
        await userEvent.click(screen.getByRole('button', { name: 'More in the morning' }));

        await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(within(screen.getByRole('region', { name: 'Morning' })).getByText('Nothing')).toBeDefined();
        expect(screen.queryByRole('region', { name: 'Unsaved changes' })).toBeNull();
    });

    it('keeps the try-out drawn and hides the bar once Save is done', async () => {
        renderHome([aCat({ wetFoods: [{ foodId: 'wet-food', morningQuarterCans: 0, eveningQuarterCans: 1 }] })]);
        await userEvent.click(screen.getByRole('button', { name: 'More in the morning' }));

        await userEvent.click(screen.getByRole('button', { name: 'Save' }));

        await waitFor(() => expect(screen.queryByRole('region', { name: 'Unsaved changes' })).toBeNull());
        const morning = within(screen.getByRole('region', { name: 'Morning' })).getByRole('listitem');
        expect(morning.textContent).toContain('a quarter of a can');
    });
});
