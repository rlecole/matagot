import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Cat } from '@/domain/cat';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { SettingsScreen } from './SettingsScreen';

const CATALOG = [
    aFood({
        id: 'pellets',
        name: 'Some Pellets',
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

const renderScreen = (cat: Cat, onChange: (cat: Cat) => void = vi.fn()) =>
    render(<SettingsScreen cat={cat} catalog={CATALOG} onChange={onChange} onBack={vi.fn()} />);

const optionsOf = (name: string) =>
    within(screen.getByRole('combobox', { name }))
        .getAllByRole('option')
        .map(({ textContent }) => textContent);

describe('SettingsScreen', () => {
    it("draws the Cat's two Meal tiles", () => {
        renderScreen(aCat({ name: 'Cat A', pellets: PELLETS }));

        expect(screen.getByRole('heading', { level: 1, name: 'Cat A' })).toBeDefined();
        expect(screen.getAllByRole('region')).toHaveLength(2);
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('names the food with no Program instead of drawing the tiles', () => {
        renderScreen(aCat({ referenceWeightLb: 9, pellets: PELLETS }));

        expect(screen.getByRole('alert').textContent).toMatch(/Some Pellets/);
        expect(screen.queryByRole('region')).toBeNull();
    });

    it('lists the Reference weights and Activity levels offered', () => {
        renderScreen(aCat({ referenceWeightLb: 11, pellets: PELLETS }));

        expect(optionsOf('Reference weight')).toEqual(['11 lb', '13 lb']);
        expect(optionsOf('Activity level')).toEqual(['low', 'normal']);
    });

    it('changes the Cat from the Portion size stepper, the name field and both lists', async () => {
        const cat = aCat({ name: 'Cat A', portionSize: 80, referenceWeightLb: 11, pellets: PELLETS });
        const onChange = vi.fn();
        renderScreen(cat, onChange);

        await userEvent.click(screen.getByRole('button', { name: 'Lower the Portion size' }));
        await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'x');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Reference weight' }), '13 lb');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Activity level' }), 'normal');

        expect(onChange.mock.calls).toEqual([
            [{ ...cat, portionSize: 79 }],
            [{ ...cat, name: 'Cat Ax' }],
            [{ ...cat, referenceWeightLb: 13 }],
            [{ ...cat, activityLevel: 'normal' }],
        ]);
    });

    it('names Back plainly and describes the Portion size stepper with its hint', () => {
        renderScreen(aCat({ pellets: PELLETS }));

        expect(screen.getByRole('button', { name: 'Back' })).toBeDefined();
        expect(screen.getByRole('group', { name: 'Portion size', description: /Royal Canin/ })).toBeDefined();
    });
});
