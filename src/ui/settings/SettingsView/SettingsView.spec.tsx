import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aFood } from '@/domain/mocks/aFood';
import { FoodLeftCatalog } from '@/domain/food/foodLeftCatalog';
import { aPelletsShown } from '../mocks/aPelletsShown';
import { aWetFoodShown } from '../mocks/aWetFoodShown';
import { aPelletsGroup, aSettingsScreenValues, aWetFoodGroup, renderSettingsView } from './mocks/renderSettingsView';

// The hook's spec owns what it computes; this spec checks only that the view draws it and reports the Owner's taps.

describe('SettingsView', () => {
    it('draws the heading and the two Meal tiles it is given', () => {
        renderSettingsView(aSettingsScreenValues({ heading: 'Unnamed' }));

        expect(screen.getByRole('heading', { level: 1, name: 'Unnamed' })).toBeDefined();
        expect(screen.getAllByRole('region')).toHaveLength(2);
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('names the food that has left the Food catalog instead of drawing the tiles', () => {
        renderSettingsView(
            aSettingsScreenValues({
                meals: { kind: 'food-left-catalog', ration: new FoodLeftCatalog('Some Pellets') },
            }),
        );

        expect(screen.getByRole('alert').textContent).toMatch(/Some Pellets/);
        expect(screen.queryByRole('region')).toBeNull();
    });

    it('gives the cat group the name and the Measured weight only, and reports the name typed and Back', async () => {
        const settings = aSettingsScreenValues();
        const onBack = vi.fn();
        renderSettingsView(settings, { onBack });
        const theCat = within(screen.getByRole('group', { name: 'The cat' }));

        await userEvent.type(theCat.getByRole('textbox', { name: 'Name' }), 'x');
        await userEvent.click(screen.getByRole('button', { name: 'Back' }));

        expect(theCat.getAllByRole('textbox')).toEqual([
            theCat.getByRole('textbox', { name: 'Name' }),
            theCat.getByRole('textbox', { name: /Measured weight/ }),
        ]);
        expect(theCat.queryByRole('combobox')).toBeNull();
        expect(settings.handleRename).toHaveBeenCalledWith('Cat Ax');
        expect(onBack).toHaveBeenCalledOnce();
    });

    it("draws each food's calories for the day before its Guide calories, and none for a food not given", () => {
        renderSettingsView(
            aSettingsScreenValues({
                pelletsGroup: aPelletsGroup({
                    pellets: [
                        aPelletsShown({ foodId: 'pellets-1', name: 'Pellets 1', dailyGrams: 52 }),
                        aPelletsShown({ foodId: 'gone', name: 'gone', dailyGrams: 20 }),
                    ],
                    foodsCalories: [{ foodId: 'pellets-1', kcal: 172 }],
                    guideCalories: [{ foodId: 'pellets-1', kcal: 201, isEstimate: false }],
                }),
                wetFoodGroup: aWetFoodGroup({
                    wetFoods: [aWetFoodShown({ foodId: 'wet-1', name: 'Wet 1' })],
                    foodsCalories: [{ foodId: 'wet-1', kcal: 50 }],
                }),
            }),
        );

        expect(screen.getByRole('group', { name: 'Pellets 1' }).textContent).toMatch(/172 kcal a day.*201 kcal/);
        expect(screen.getByRole('group', { name: 'Wet 1' }).textContent).toContain('50 kcal a day');
        expect(screen.getByRole('group', { name: 'gone' }).textContent).not.toMatch(/kcal/);
    });

    it("draws each food's Guide calories on its line, marking an estimate", () => {
        const guideCalories = [
            { foodId: 'pellets', kcal: 201, isEstimate: false },
            { foodId: 'wet-1', kcal: 152, isEstimate: true },
        ];
        renderSettingsView(
            aSettingsScreenValues({
                pelletsGroup: aPelletsGroup({
                    pellets: [aPelletsShown({ foodId: 'pellets', name: 'Some Pellets', dailyGrams: 30 })],
                    guideCalories,
                }),
                wetFoodGroup: aWetFoodGroup({
                    wetFoods: [aWetFoodShown({ foodId: 'wet-1', name: 'Wet 1' })],
                    guideCalories,
                }),
            }),
        );
        const pellets = screen.getByRole('group', { name: 'Some Pellets' }).textContent;
        const wetFood = screen.getByRole('group', { name: 'Wet 1' }).textContent;

        expect(pellets).toContain('201 kcal');
        expect(pellets).not.toMatch(/estimate/);
        expect(wetFood).toContain('152 kcal');
        expect(wetFood).toMatch(/estimate/);
    });

    it('draws no Guide calories line for a food the guide gives no reading for', () => {
        const guideCalories = [{ foodId: 'pellets-1', kcal: 201, isEstimate: false }];
        renderSettingsView(
            aSettingsScreenValues({
                pelletsGroup: aPelletsGroup({
                    pellets: [
                        aPelletsShown({ foodId: 'pellets-1', name: 'Pellets 1', dailyGrams: 30 }),
                        aPelletsShown({ foodId: 'pellets-2', name: 'Pellets 2', dailyGrams: 20 }),
                    ],
                    guideCalories,
                }),
                wetFoodGroup: aWetFoodGroup({
                    wetFoods: [aWetFoodShown({ foodId: 'wet-1', name: 'Wet 1' })],
                    guideCalories,
                }),
            }),
        );

        expect(screen.getByRole('group', { name: 'Pellets 1' }).textContent).toContain('201 kcal');
        expect(screen.getByRole('group', { name: 'Pellets 2' }).textContent).not.toMatch(/kcal/);
        expect(screen.getByRole('group', { name: 'Wet 1' }).textContent).not.toMatch(/kcal/);
    });

    it("shows the Cat's Measured weight and reports what is typed in it", async () => {
        const settings = aSettingsScreenValues();
        renderSettingsView(settings);
        const field = screen.getByRole('textbox', { name: 'Measured weight' });
        expect(field).toHaveProperty('value', '12.4');

        await userEvent.clear(field);

        expect(settings.handleSetMeasuredWeight).toHaveBeenCalledWith('');
    });

    it('draws the Whole day, Wet food, Pellets and The cat groups in that order', () => {
        renderSettingsView(aSettingsScreenValues());

        expect(screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)).toEqual([
            'Whole day',
            'Wet food',
            'Pellets',
            'The cat',
        ]);
    });

    it('passes the Pellets group the pellet foods and foods to add given, and the matching handlers', async () => {
        const pelletsGroup = aPelletsGroup({
            pellets: [
                aPelletsShown({ foodId: 'pellets-1', name: 'Pellets 1', dailyGrams: 26 }),
                aPelletsShown({
                    foodId: 'pellets-2',
                    name: 'Pellets 2',
                    column: 'low',
                    dailyGrams: 24,
                    columnChoices: [
                        { column: 'low', label: 'low activity' },
                        { column: 'normal', label: 'normal activity' },
                    ],
                }),
            ],
            pelletsToAdd: [aFood({ id: 'other', name: 'Other Pellets' })],
            foodsCalories: [{ foodId: 'pellets-2', kcal: 79, percentOfTarget: 40 }],
        });
        renderSettingsView(aSettingsScreenValues({ pelletsGroup }));

        await userEvent.type(screen.getByRole('textbox', { name: 'Percent of target of Pellets 2' }), '1');
        await userEvent.click(screen.getByRole('button', { name: 'Remove Pellets 2' }));
        await userEvent.type(screen.getByRole('textbox', { name: 'Daily grams of Pellets 1' }), '5');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Add pellets' }), 'Other Pellets');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Guide column' }), 'normal activity');
        const servingTimeOfPellets1 = within(screen.getByRole('group', { name: 'Pellets 1' })).getByRole('combobox', {
            name: 'Serving time',
        });
        await userEvent.selectOptions(servingTimeOfPellets1, 'Evening only');

        expect(pelletsGroup.onRemovePellets).toHaveBeenCalledWith('pellets-2');
        expect(pelletsGroup.onChooseServingTime).toHaveBeenCalledWith('pellets-1', 'evening');
        expect(pelletsGroup.onChooseColumn).toHaveBeenCalledWith('pellets-2', 'normal');
        expect(pelletsGroup.onSetDailyGrams).toHaveBeenCalledWith('pellets-1', '265');
        expect(pelletsGroup.onSetPercentOfTarget).toHaveBeenCalledWith('pellets-2', '401');
        expect(pelletsGroup.onAddPellets).toHaveBeenCalledWith('other');
    });

    it('passes the Wet food group the Wet foods, foods to add and Can step line given, and its handlers', async () => {
        const wetFoodGroup = aWetFoodGroup({
            wetFoods: [
                aWetFoodShown({
                    foodId: 'wet-1',
                    name: 'Wet 1',
                    column: 'Loss',
                    columnChoices: [
                        { column: 'Loss', label: 'Loss' },
                        { column: 'Kept', label: 'Kept' },
                    ],
                }),
            ],
            wetFoodsToAdd: [aFood({ id: 'other-wet', name: 'Other Wet' })],
            isCanStepLineShown: true,
        });
        renderSettingsView(aSettingsScreenValues({ wetFoodGroup }));

        await userEvent.click(screen.getByRole('button', { name: 'Remove Wet 1' }));
        await userEvent.click(screen.getByRole('button', { name: 'More a day' }));
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Serving time' }), 'Both meals');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Guide column' }), 'Kept');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Add wet food' }), 'Other Wet');

        expect(wetFoodGroup.onRemoveWetFood).toHaveBeenCalledWith('wet-1');
        expect(wetFoodGroup.onStepCans).toHaveBeenCalledWith({ foodId: 'wet-1', direction: 'up' });
        expect(wetFoodGroup.onChooseServingTime).toHaveBeenCalledWith('wet-1', 'both');
        expect(wetFoodGroup.onChooseColumn).toHaveBeenCalledWith('wet-1', 'Kept');
        expect(wetFoodGroup.onAddWetFood).toHaveBeenCalledWith('other-wet');
        expect(within(screen.getByRole('group', { name: 'Wet food' })).getByRole('note')).toBeDefined();
    });

    it('ends the screen with Remove, named as the heading, and reports the removal once confirmed', async () => {
        const onRemove = vi.fn();
        renderSettingsView(aSettingsScreenValues({ heading: 'Unnamed' }), { onRemove });

        const last = screen.getAllByRole('button').at(-1);
        expect(last?.textContent).toBe('Remove Unnamed');
        await userEvent.click(screen.getByRole('button', { name: 'Remove Unnamed' }));
        await userEvent.click(screen.getByRole('button', { name: 'Yes, remove' }));

        expect(onRemove).toHaveBeenCalledOnce();
    });
});
