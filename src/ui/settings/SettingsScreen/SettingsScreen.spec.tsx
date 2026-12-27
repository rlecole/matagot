import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { SettingsScreen } from './SettingsScreen';

const CATALOG = [aFood({ id: 'pellets', name: 'Some Pellets' })];
const PELLETS = [{ foodId: 'pellets', share: 100 }];

const renderScreen = (cat: Cat) =>
    render(<SettingsScreen cat={cat} catalog={CATALOG} onChange={vi.fn()} onBack={vi.fn()} />);

describe('SettingsScreen', () => {
    it("draws the Cat's two Meal tiles", () => {
        renderScreen(aCat({ name: 'Cat A', pellets: PELLETS }));

        expect(screen.getByRole('heading', { level: 1, name: 'Cat A' })).toBeDefined();
        expect(screen.getAllByRole('region')).toHaveLength(2);
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('names the food with no Program instead of drawing the tiles', () => {
        renderScreen(aCat({ referenceWeightLb: 13, pellets: PELLETS }));

        expect(screen.getByRole('alert').textContent).toMatch(/Some Pellets/);
        expect(screen.queryByRole('region')).toBeNull();
    });
});
