import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFoodShown } from '@/domain/mocks/aWetFoodShown';
import type { WetFoodShown } from '@/domain/wetFoods';
import { WetFoodGroup } from './WetFoodGroup';

// The hook's spec owns which Wet foods, columns and foods to add show; this spec checks that the group draws them.

const BY_ACTIVITY = aWetFoodShown({
    foodId: 'by-activity',
    name: 'By Activity',
    dailyQuarterCans: 6,
});
const COLUMNS = ['Weight Loss', 'Post Weight-loss Maintenance'];
const NAMED_COLUMNS = aWetFoodShown({ foodId: 'named-columns', name: 'Named Columns', columns: COLUMNS });

const handlers = () => ({
    onAddWetFood: vi.fn(),
    onRemoveWetFood: vi.fn(),
    onChooseColumn: vi.fn(),
    onChooseServingTime: vi.fn(),
    onStepCans: vi.fn(),
});

const renderGroup = (wetFoods: readonly WetFoodShown[], on = handlers(), wetFoodsToAdd = [aFood()]) =>
    render(
        <WetFoodGroup
            wetFoods={wetFoods}
            foodsCalories={[]}
            guideCalories={[]}
            wetFoodsToAdd={wetFoodsToAdd}
            {...on}
        />,
    );

describe('WetFoodGroup', () => {
    it("draws a Wet food's calories for the day before its Guide calories", () => {
        render(
            <WetFoodGroup
                wetFoods={[BY_ACTIVITY]}
                foodsCalories={[{ foodId: 'by-activity', kcal: 50 }]}
                guideCalories={[{ foodId: 'by-activity', kcal: 152, isEstimate: false }]}
                wetFoodsToAdd={[]}
                {...handlers()}
            />,
        );

        expect(screen.getByRole('group', { name: 'By Activity' }).textContent).toMatch(/50 kcal a day.*152 kcal/);
    });

    it('lists each Wet food with a remove button', async () => {
        const on = handlers();
        renderGroup([BY_ACTIVITY, NAMED_COLUMNS], on);

        await userEvent.click(screen.getByRole('button', { name: 'Remove Named Columns' }));

        expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(2);
        expect(on.onRemoveWetFood.mock.calls).toEqual([['named-columns']]);
    });

    it('gives each Wet food one daily Can stepper, passing on a step of its own food', async () => {
        const on = handlers();
        renderGroup([BY_ACTIVITY, NAMED_COLUMNS], on);

        const food = screen.getByRole('group', { name: 'By Activity' });
        expect(food.textContent).toContain('1½');
        await userEvent.click(within(food).getByRole('button', { name: 'More a day' }));
        const other = screen.getByRole('group', { name: 'Named Columns' });
        await userEvent.click(within(other).getByRole('button', { name: 'Less a day' }));

        expect(on.onStepCans.mock.calls).toEqual([
            [{ foodId: 'by-activity', direction: 'up' }],
            [{ foodId: 'named-columns', direction: 'down' }],
        ]);
    });

    it('gives each Wet food a Serving time picker, its own selected, and passes on the one picked', async () => {
        const on = handlers();
        renderGroup([BY_ACTIVITY, aWetFoodShown({ ...NAMED_COLUMNS, servingTime: 'morning' })], on);

        const picker = within(screen.getByRole('group', { name: 'Named Columns' })).getByRole('combobox', {
            name: 'Serving time',
        });
        expect(
            within(picker)
                .getAllByRole('option')
                .map((option) => option.getAttribute('value')),
        ).toEqual(['both', 'morning', 'evening']);
        expect(picker).toHaveProperty('value', 'morning');
        expect(screen.getAllByRole('combobox', { name: 'Serving time' })).toHaveLength(2);
        await userEvent.selectOptions(picker, 'Evening only');

        expect(on.onChooseServingTime.mock.calls).toEqual([['named-columns', 'evening']]);
    });

    it("shows a guide column picker with the guide's own columns only for a food that gives them", async () => {
        const on = handlers();
        const chosen = aWetFoodShown({
            foodId: 'named-columns',
            name: 'Named Columns',
            columns: COLUMNS,
            column: 'Weight Loss',
        });
        renderGroup([BY_ACTIVITY, chosen], on);

        const picker = within(screen.getByRole('group', { name: 'Named Columns' })).getByRole('combobox', {
            name: 'Guide column',
        });
        expect(
            within(picker)
                .getAllByRole('option')
                .map(({ textContent }) => textContent),
        ).toEqual(['Weight Loss', 'Post Weight-loss Maintenance']);
        expect(within(picker).getByRole('option', { selected: true }).textContent).toBe('Weight Loss');
        expect(
            within(screen.getByRole('group', { name: 'By Activity' })).queryByRole('combobox', {
                name: 'Guide column',
            }),
        ).toBeNull();

        await userEvent.selectOptions(picker, 'Post Weight-loss Maintenance');

        expect(on.onChooseColumn.mock.calls).toEqual([['named-columns', 'Post Weight-loss Maintenance']]);
    });

    it('shows no column chosen when the Wet food has none, so any column can be picked', async () => {
        const on = handlers();
        renderGroup([NAMED_COLUMNS], on);

        const picker = screen.getByRole('combobox', { name: 'Guide column' });
        expect(within(picker).getByRole('option', { selected: true })).toHaveProperty('value', '');
        await userEvent.selectOptions(picker, 'Weight Loss');

        expect(on.onChooseColumn.mock.calls).toEqual([['named-columns', 'Weight Loss']]);
    });

    it('shows a column the guide no longer names as selected but not pickable, any column offered', async () => {
        const on = handlers();
        renderGroup([aWetFoodShown({ foodId: 'named-columns', columns: COLUMNS, columnNoLongerNamed: 'Senior' })], on);

        const picker = screen.getByRole('combobox', { name: 'Guide column' });
        const held = within(picker).getByRole('option', { selected: true });
        expect(held).toMatchObject({ textContent: 'Senior', disabled: true });
        await userEvent.selectOptions(picker, 'Weight Loss');

        expect(on.onChooseColumn.mock.calls).toEqual([['named-columns', 'Weight Loss']]);
    });

    it('offers to add the Wet foods it is given and reports the one picked', async () => {
        const on = handlers();
        renderGroup([], on, [aFood({ id: 'one', name: 'One' }), aFood({ id: 'more', name: 'More' })]);

        const add = screen.getByRole('combobox', { name: 'Add wet food' });
        await userEvent.selectOptions(add, 'More');

        expect(within(add).getByRole('option', { name: 'One' })).toBeDefined();
        expect(on.onAddWetFood.mock.calls).toEqual([['more']]);
    });
});
