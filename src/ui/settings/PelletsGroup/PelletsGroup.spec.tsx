import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aFood } from '@/domain/mocks/aFood';
import type { FoodCaloriesShown } from '@/domain/calories/foodCalories';
import type { PelletsShown } from '../foodsShown';
import { aPelletsShown } from '../mocks/aPelletsShown';
import { PelletsGroup } from './PelletsGroup';

// The hook's spec owns which foods are offered; this spec checks that the group draws them.

const BY_ACTIVITY = [
    { column: 'low', label: 'low activity' },
    { column: 'normal', label: 'normal activity' },
];
const ONE = [aPelletsShown({ foodId: 'pellets-1', name: 'Pellets 1', dailyGrams: 30 })];
const THREE = [
    aPelletsShown({
        foodId: 'pellets-1',
        name: 'Pellets 1',
        column: 'low',
        dailyGrams: 26,
        columnChoices: BY_ACTIVITY,
    }),
    aPelletsShown({
        foodId: 'pellets-2',
        name: 'Pellets 2',
        column: 'low',
        dailyGrams: 24,
        columnChoices: BY_ACTIVITY,
    }),
    aPelletsShown({ foodId: 'pellets-3', name: 'Pellets 3', dailyGrams: 0 }),
];

const handlers = () => ({
    onAddPellets: vi.fn(),
    onRemovePellets: vi.fn(),
    onSetDailyGrams: vi.fn(),
    onSetPercentOfTarget: vi.fn(),
    onChooseColumn: vi.fn(),
    onChooseServingTime: vi.fn(),
});

const renderGroup = (
    pellets: readonly PelletsShown[],
    on = handlers(),
    pelletsToAdd = [aFood({ id: 'other', name: 'Other Pellets' })],
    foodsCalories: readonly FoodCaloriesShown[] = [],
) =>
    render(
        <PelletsGroup
            pellets={pellets}
            foodsCalories={foodsCalories}
            guideCalories={[]}
            pelletsToAdd={pelletsToAdd}
            {...on}
        />,
    );

const percentField = (name: string) => screen.queryByRole('textbox', { name: `Percent of target of ${name}` });

describe('PelletsGroup', () => {
    it('lists each pellet food with a remove button', async () => {
        const on = handlers();
        renderGroup(THREE, on);

        await userEvent.click(screen.getByRole('button', { name: 'Remove Pellets 2' }));

        expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(3);
        expect(on.onRemovePellets.mock.calls).toEqual([['pellets-2']]);
    });

    it('gives each pellet food its daily grams, and reports what is typed for it', async () => {
        const on = handlers();
        renderGroup(THREE, on);

        await userEvent.type(screen.getByRole('textbox', { name: 'Daily grams of Pellets 1' }), '5');

        expect(screen.getByRole('textbox', { name: 'Daily grams of Pellets 2' })).toHaveProperty('value', '24');
        expect(on.onSetDailyGrams.mock.calls).toEqual([['pellets-1', '265']]);
    });

    it('gives a pellet food with a percent of target a field for it, in place of the percent on its line', async () => {
        const on = handlers();
        renderGroup(THREE, on, [], [{ foodId: 'pellets-2', kcal: 172, percentOfTarget: 84 }]);

        expect(percentField('Pellets 2')).toHaveProperty('value', '84');
        expect(percentField('Pellets 1')).toBeNull();
        expect(screen.getByText('172 kcal a day')).toBeDefined();
        await userEvent.type(percentField('Pellets 2')!, '5');

        expect(on.onSetPercentOfTarget.mock.calls).toEqual([['pellets-2', '845']]);
    });

    // A Cat with no Calorie target gives its foods no percent, and a food that has left the Food catalog has no figure.
    it('gives no percent field to a pellet food with no percent of target', () => {
        renderGroup(THREE, handlers(), [], [{ foodId: 'pellets-1', kcal: 172 }]);

        expect(screen.queryAllByRole('textbox', { name: /^Percent of target/ })).toEqual([]);
    });

    it("draws each pellet food's guide column picker on its line, reporting the column picked for it", async () => {
        const on = handlers();
        renderGroup(THREE, on);

        const picker = within(screen.getByRole('group', { name: 'Pellets 2' })).getByRole('combobox', {
            name: 'Guide column',
        });
        await userEvent.selectOptions(picker, 'normal activity');

        expect(on.onChooseColumn.mock.calls).toEqual([['pellets-2', 'normal']]);
    });

    it('gives each pellet food a Serving time picker, its own selected, and passes on the one picked', async () => {
        const on = handlers();
        renderGroup([THREE[0], aPelletsShown({ ...THREE[1], servingTime: 'evening' })], on);

        const picker = within(screen.getByRole('group', { name: 'Pellets 2' })).getByRole('combobox', {
            name: 'Serving time',
        });
        expect(picker).toHaveProperty('value', 'evening');
        expect(screen.getAllByRole('combobox', { name: 'Serving time' })).toHaveLength(2);
        await userEvent.selectOptions(picker, 'Morning only');

        expect(on.onChooseServingTime.mock.calls).toEqual([['pellets-2', 'morning']]);
    });

    it('offers to add the pellet foods it is given and reports the one picked', async () => {
        const on = handlers();
        renderGroup(ONE, on, [aFood({ id: 'other', name: 'Other Pellets' }), aFood({ id: 'more', name: 'More' })]);

        const add = screen.getByRole('combobox', { name: 'Add pellets' });
        await userEvent.selectOptions(add, 'More');

        expect(
            within(add)
                .getAllByRole('option')
                .map(({ textContent }) => textContent),
        ).toEqual(['+ Add pellets', 'Other Pellets', 'More']);
        expect(on.onAddPellets.mock.calls).toEqual([['more']]);
    });

    it('says wet food only when the Cat has no Pellets', () => {
        renderGroup([]);

        expect(screen.getByText(/wet food only/)).toBeDefined();
        expect(screen.getByRole('combobox', { name: 'Add pellets' })).toBeDefined();
    });

    it('does not say wet food only to a Cat that eats a pellet food', () => {
        renderGroup(ONE);

        expect(screen.queryByText(/wet food only/)).toBeNull();
    });
});
