import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aPelletsShown } from '@/domain/mocks/aPelletsShown';
import { aWetFoodShown } from '@/domain/mocks/aWetFoodShown';
import { FoodLeftCatalog } from '@/domain/foodLeftCatalog';
import type { SettingsScreenValues } from '../useSettingsScreen/useSettingsScreen';
import { SettingsView } from './SettingsView';

// The hook's spec owns what it computes; this spec checks only that the view draws it and reports the Owner's taps.

const NOTHING_SERVED = { pellets: [], wetFoods: [] };

const settingsGiven = (fields: Partial<SettingsScreenValues> = {}): SettingsScreenValues => ({
    heading: 'Cat A',
    meals: { kind: 'served', ration: { kind: 'no-food' }, morning: NOTHING_SERVED, evening: NOTHING_SERVED },
    calorieSuggestions: { guideCalories: [], target: { status: 'unavailable' } },
    foodsCalories: [],
    handleUseCalorieSuggestion: vi.fn(),
    handleSetMeasuredWeight: vi.fn(),
    handleSetCalorieTarget: vi.fn(),
    handleRename: vi.fn(),
    pellets: [],
    pelletsToAdd: [],
    morningShareEnds: { morning: '50%', evening: '50%' },
    handleAddPellets: vi.fn(),
    handleRemovePellets: vi.fn(),
    handleSetDailyGrams: vi.fn(),
    handleSetMorningShare: vi.fn(),
    wetFoods: [],
    wetFoodsToAdd: [],
    handleAddWetFood: vi.fn(),
    handleRemoveWetFood: vi.fn(),
    handleChooseColumn: vi.fn(),
    handleChooseServingTime: vi.fn(),
    handleStepCans: vi.fn(),
    ...fields,
});

interface RenderOptions {
    onBack?: () => void;
    onRemove?: () => void;
    calorieTarget?: number;
}

const renderView = (
    settings: SettingsScreenValues,
    { onBack = vi.fn(), onRemove = vi.fn(), calorieTarget }: RenderOptions = {},
) =>
    render(
        <SettingsView
            cat={aCat({
                name: 'Cat A',
                morningShare: 35,
                measuredWeightLb: 12.4,
                calorieTarget,
            })}
            settings={settings}
            onBack={onBack}
            onRemove={onRemove}
        />,
    );

describe('SettingsView', () => {
    it('draws the heading and the two Meal tiles it is given', () => {
        renderView(settingsGiven({ heading: 'Unnamed' }));

        expect(screen.getByRole('heading', { level: 1, name: 'Unnamed' })).toBeDefined();
        expect(screen.getAllByRole('region')).toHaveLength(2);
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('names the food that has left the Food catalog instead of drawing the tiles', () => {
        renderView(
            settingsGiven({ meals: { kind: 'food-left-catalog', problem: new FoodLeftCatalog('Some Pellets') } }),
        );

        expect(screen.getByRole('alert').textContent).toMatch(/Some Pellets/);
        expect(screen.queryByRole('region')).toBeNull();
    });

    it('gives the cat group the name and the Measured weight only, and reports the name typed and Back', async () => {
        const settings = settingsGiven();
        const onBack = vi.fn();
        renderView(settings, { onBack });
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
        renderView(
            settingsGiven({
                pellets: [
                    aPelletsShown({ foodId: 'pellets-1', name: 'Pellets 1', dailyGrams: 52 }),
                    aPelletsShown({ foodId: 'gone', name: 'gone', dailyGrams: 20 }),
                ],
                wetFoods: [aWetFoodShown({ foodId: 'wet-1', name: 'Wet 1' })],
                foodsCalories: [
                    { foodId: 'pellets-1', kcal: 172 },
                    { foodId: 'wet-1', kcal: 50 },
                ],
                calorieSuggestions: {
                    guideCalories: [{ foodId: 'pellets-1', kcal: 201, isEstimate: false }],
                    target: { status: 'unavailable' },
                },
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
        renderView(
            settingsGiven({
                pellets: [aPelletsShown({ foodId: 'pellets', name: 'Some Pellets', dailyGrams: 30 })],
                wetFoods: [aWetFoodShown({ foodId: 'wet-1', name: 'Wet 1' })],
                calorieSuggestions: { guideCalories, target: { status: 'unavailable' } },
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
        renderView(
            settingsGiven({
                pellets: [
                    aPelletsShown({ foodId: 'pellets-1', name: 'Pellets 1', dailyGrams: 30 }),
                    aPelletsShown({ foodId: 'pellets-2', name: 'Pellets 2', dailyGrams: 20 }),
                ],
                wetFoods: [aWetFoodShown({ foodId: 'wet-1', name: 'Wet 1' })],
                calorieSuggestions: { guideCalories, target: { status: 'unavailable' } },
            }),
        );

        expect(screen.getByRole('group', { name: 'Pellets 1' }).textContent).toContain('201 kcal');
        expect(screen.getByRole('group', { name: 'Pellets 2' }).textContent).not.toMatch(/kcal/);
        expect(screen.getByRole('group', { name: 'Wet 1' }).textContent).not.toMatch(/kcal/);
    });

    it('draws the Suggested calorie target in the Whole day group, with a Use button it reports', async () => {
        const target = { status: 'suggested', kcal: 205, isEstimate: false } as const;
        const settings = settingsGiven({ calorieSuggestions: { guideCalories: [], target } });
        renderView(settings);
        const wholeDay = within(screen.getByRole('group', { name: 'Whole day' }));

        await userEvent.click(wholeDay.getByRole('button', { name: /Suggested calorie target/ }));

        expect(wholeDay.getByRole('note').textContent).toContain('205 kcal');
        expect(wholeDay.getByRole('note').textContent).not.toMatch(/estimate/);
        expect(settings.handleUseCalorieSuggestion).toHaveBeenCalledOnce();
    });

    it('marks the Suggested calorie target as an estimate, and not the Calorie target field', () => {
        const target = { status: 'suggested', kcal: 152, isEstimate: true } as const;
        renderView(settingsGiven({ calorieSuggestions: { guideCalories: [], target } }), { calorieTarget: 152 });
        const wholeDay = screen.getByRole('group', { name: 'Whole day' });

        expect(within(wholeDay).getByRole('note').textContent).toMatch(/152 kcal\W+an estimate\b/);
        // A count of 1 means the note holds the mark, so the Calorie target field carries none.
        expect(wholeDay.textContent?.match(/estimate/g)).toHaveLength(1);
        expect(within(wholeDay).getByRole('textbox', { name: 'Calorie target' })).toHaveProperty('value', '152');
    });

    it('asks for a Measured weight in place of a Suggested calorie target', () => {
        renderView(settingsGiven({ calorieSuggestions: { guideCalories: [], target: { status: 'unweighed' } } }));

        expect(screen.getByRole('note').textContent).toMatch(/measured weight/);
        expect(screen.queryByRole('button', { name: /Use/ })).toBeNull();
    });

    it('says in the Whole day group that there is no suggestion, naming the food that has no Feeding guide', () => {
        const target = { status: 'no-guide', foodName: 'Other brand' } as const;
        renderView(settingsGiven({ calorieSuggestions: { guideCalories: [], target } }));

        const wholeDay = within(screen.getByRole('group', { name: 'Whole day' }));
        expect(wholeDay.getByRole('note').textContent).toContain('Other brand');
        expect(screen.queryByRole('button', { name: /Use/ })).toBeNull();
    });

    it('draws no suggestion line in the Whole day group when no suggestion is available', () => {
        renderView(settingsGiven({ calorieSuggestions: { guideCalories: [], target: { status: 'unavailable' } } }));

        expect(within(screen.getByRole('group', { name: 'Whole day' })).queryByRole('note')).toBeNull();
        expect(screen.queryByRole('button', { name: /Use/ })).toBeNull();
    });

    it("shows the Cat's Measured weight and reports what is typed in it", async () => {
        const settings = settingsGiven();
        renderView(settings);
        const field = screen.getByRole('textbox', { name: 'Measured weight' });
        expect(field).toHaveProperty('value', '12.4');

        await userEvent.clear(field);

        expect(settings.handleSetMeasuredWeight).toHaveBeenCalledWith('');
    });

    it("shows the Cat's Calorie target in the Whole day group and reports what is typed in it", async () => {
        const settings = settingsGiven();
        renderView(settings, { calorieTarget: 222 });
        const wholeDay = screen.getByRole('group', { name: 'Whole day' });
        const field = within(wholeDay).getByRole('textbox', { name: 'Calorie target' });
        expect(field).toHaveProperty('value', '222');

        await userEvent.type(field, '5');

        expect(settings.handleSetCalorieTarget).toHaveBeenCalledWith('2225');
    });

    it('shows an empty Calorie target field for a Cat with none', () => {
        renderView(settingsGiven());

        expect(screen.getByRole('textbox', { name: 'Calorie target' })).toHaveProperty('value', '');
    });

    it('draws the Whole day, Pellets, Wet food and The cat groups in that order', () => {
        renderView(settingsGiven());

        expect(screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)).toEqual([
            'Whole day',
            'Pellets',
            'Wet food',
            'The cat',
        ]);
    });

    it.each([
        { case: 'with Pellets', pellets: [aPelletsShown({ foodId: 'pellets-1', name: 'Pellets 1', dailyGrams: 26 })] },
        { case: 'with no Pellets', pellets: [] },
    ])(
        'sets the Morning share in the Whole day group for a Cat $case, in steps of 5%, both ends labelled',
        ({ pellets }) => {
            renderView(
                settingsGiven({ pellets, morningShareEnds: { morning: 'morning end', evening: 'evening end' } }),
            );

            const wholeDay = within(screen.getByRole('group', { name: 'Whole day' }));
            const slider = wholeDay.getByRole('slider', {
                name: 'Morning share',
                description: /morning end.*evening end/,
            });
            expect(slider).toMatchObject({ min: '0', max: '100', step: '5', value: '35' });
        },
    );

    it('passes the Pellets group the pellet foods and foods to add given, and the matching handlers', async () => {
        const settings = settingsGiven({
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
        });
        renderView(settings);

        await userEvent.click(screen.getByRole('button', { name: 'Remove Pellets 2' }));
        await userEvent.type(screen.getByRole('textbox', { name: 'Daily grams of Pellets 1' }), '5');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Add pellets' }), 'Other Pellets');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Guide column' }), 'normal activity');

        expect(settings.handleRemovePellets).toHaveBeenCalledWith('pellets-2');
        expect(settings.handleChooseColumn).toHaveBeenCalledWith('pellets-2', 'normal');
        expect(settings.handleSetDailyGrams).toHaveBeenCalledWith('pellets-1', '265');
        expect(settings.handleAddPellets).toHaveBeenCalledWith('other');
    });

    it('passes the Wet food group the Wet foods and foods to add given, and the matching handlers', async () => {
        const settings = settingsGiven({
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
        });
        renderView(settings);

        await userEvent.click(screen.getByRole('button', { name: 'Remove Wet 1' }));
        await userEvent.click(screen.getByRole('button', { name: 'More a day' }));
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Serving time' }), 'Both meals');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Guide column' }), 'Kept');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Add wet food' }), 'Other Wet');

        expect(settings.handleRemoveWetFood).toHaveBeenCalledWith('wet-1');
        expect(settings.handleStepCans).toHaveBeenCalledWith({ foodId: 'wet-1', direction: 'up' });
        expect(settings.handleChooseServingTime).toHaveBeenCalledWith('wet-1', 'both');
        expect(settings.handleChooseColumn).toHaveBeenCalledWith('wet-1', 'Kept');
        expect(settings.handleAddWetFood).toHaveBeenCalledWith('other-wet');
    });

    it('ends the screen with Remove, named as the heading, and reports the removal once confirmed', async () => {
        const onRemove = vi.fn();
        renderView(settingsGiven({ heading: 'Unnamed' }), { onRemove });

        const last = screen.getAllByRole('button').at(-1);
        expect(last?.textContent).toBe('Remove Unnamed');
        await userEvent.click(screen.getByRole('button', { name: 'Remove Unnamed' }));
        await userEvent.click(screen.getByRole('button', { name: 'Yes, remove' }));

        expect(onRemove).toHaveBeenCalledOnce();
    });
});
