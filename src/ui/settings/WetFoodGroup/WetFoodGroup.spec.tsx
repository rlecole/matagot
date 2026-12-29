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
const NAMED_COLUMNS = aWetFoodShown({
    foodId: 'named-columns',
    name: 'Named Columns',
    column: 'Weight Loss',
    columnChoices: [
        { column: 'Weight Loss', label: 'Weight Loss' },
        { column: 'Post Weight-loss Maintenance', label: 'Post Weight-loss Maintenance' },
    ],
});

const LINE = "Changing the cans adjusts the pellets to keep the day's calories.";

const handlers = () => ({
    onAddWetFood: vi.fn(),
    onRemoveWetFood: vi.fn(),
    onChooseColumn: vi.fn(),
    onChooseServingTime: vi.fn(),
    onStepCans: vi.fn(),
});

const renderGroup = (
    wetFoods: readonly WetFoodShown[],
    on = handlers(),
    wetFoodsToAdd = [aFood()],
    isCanStepLineShown = false,
) =>
    render(
        <WetFoodGroup
            wetFoods={wetFoods}
            isCanStepLineShown={isCanStepLineShown}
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
                isCanStepLineShown={false}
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

    it("draws each Wet food's guide column picker on its line, reporting the column picked for it", async () => {
        const on = handlers();
        renderGroup([BY_ACTIVITY, NAMED_COLUMNS], on);

        const picker = within(screen.getByRole('group', { name: 'Named Columns' })).getByRole('combobox', {
            name: 'Guide column',
        });
        await userEvent.selectOptions(picker, 'Post Weight-loss Maintenance');

        expect(on.onChooseColumn.mock.calls).toEqual([['named-columns', 'Post Weight-loss Maintenance']]);
    });

    it('offers to add the Wet foods it is given and reports the one picked', async () => {
        const on = handlers();
        renderGroup([], on, [aFood({ id: 'one', name: 'One' }), aFood({ id: 'more', name: 'More' })]);

        const add = screen.getByRole('combobox', { name: 'Add wet food' });
        await userEvent.selectOptions(add, 'More');

        expect(within(add).getByRole('option', { name: 'One' })).toBeDefined();
        expect(on.onAddWetFood.mock.calls).toEqual([['more']]);
    });

    it('says under its title, before its Wet foods, that changing the cans adjusts the pellets', () => {
        renderGroup([BY_ACTIVITY], handlers(), [], true);

        const group = screen.getByRole('group', { name: 'Wet food' });
        const title = within(group).getByRole('heading', { name: 'Wet food' });
        const note = within(group).getByRole('note');
        const firstWetFood = within(group).getByRole('group', { name: 'By Activity' });
        expect(note.textContent).toBe(LINE);
        expect(title.compareDocumentPosition(note)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        expect(note.compareDocumentPosition(firstWetFood)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('draws no line about the cans when it is not asked to', () => {
        renderGroup([BY_ACTIVITY]);

        expect(screen.queryByRole('note')).toBeNull();
    });
});
