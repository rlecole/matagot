import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aFood } from '@/domain/mocks/aFood';
import { aWetFoodShown } from '@/domain/mocks/aWetFoodShown';
import { NoProgram } from '@/domain/noProgram';
import { NO_SUGGESTION_REASONS, type NoSuggestionReason } from '@/domain/suggestedPortionSize';
import type { SettingsScreenValues } from '../useSettingsScreen/useSettingsScreen';
import { SettingsView } from './SettingsView';

// The hook's spec owns what it computes; this spec checks only that the view draws it and reports the Owner's taps.

const NOTHING_SERVED = { pellets: [], wetFoods: [] };

const settingsGiven = (fields: Partial<SettingsScreenValues> = {}): SettingsScreenValues => ({
    heading: 'Cat A',
    meals: { kind: 'served', ration: { kind: 'no-food' }, morning: NOTHING_SERVED, evening: NOTHING_SERVED },
    referenceWeights: [11],
    activityLevels: ['low'],
    suggestion: { status: 'none' },
    calorieSuggestions: { guideCalories: [], target: { status: 'unavailable' } },
    handleStepPortionSize: vi.fn(),
    handleUseSuggestion: vi.fn(),
    handleUseCalorieSuggestion: vi.fn(),
    handleSetMeasuredWeight: vi.fn(),
    handleSetCalorieTarget: vi.fn(),
    handleRename: vi.fn(),
    handleChooseReferenceWeight: vi.fn(),
    handleChooseActivityLevel: vi.fn(),
    pellets: [],
    pelletsToAdd: [],
    morningShareEnds: { morning: '50%', evening: '50%' },
    handleAddPellets: vi.fn(),
    handleRemovePellets: vi.fn(),
    handleStepShare: vi.fn(),
    handleSetMorningShare: vi.fn(),
    wetFoods: [],
    wetFoodsToAdd: [],
    handleAddWetFood: vi.fn(),
    handleRemoveWetFood: vi.fn(),
    handleChooseColumn: vi.fn(),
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
                portionSize: 80,
                referenceWeightLb: 13,
                activityLevel: 'normal',
                morningShare: 35,
                measuredWeightLb: 12.4,
                calorieTarget,
            })}
            settings={settings}
            onBack={onBack}
            onRemove={onRemove}
        />,
    );

const optionsOf = (name: string) =>
    within(screen.getByRole('combobox', { name }))
        .getAllByRole('option')
        .map(({ textContent }) => textContent);

describe('SettingsView', () => {
    it('draws the heading and the two Meal tiles it is given', () => {
        renderView(settingsGiven({ heading: 'Unnamed' }));

        expect(screen.getByRole('heading', { level: 1, name: 'Unnamed' })).toBeDefined();
        expect(screen.getAllByRole('region')).toHaveLength(2);
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('names the food with no Program instead of drawing the tiles', () => {
        renderView(settingsGiven({ meals: { kind: 'no-program', problem: new NoProgram('Some Pellets') } }));

        expect(screen.getByRole('alert').textContent).toMatch(/Some Pellets/);
        expect(screen.queryByRole('region')).toBeNull();
    });

    it("shows the Cat's name, Portion size, Reference weight and Activity level", () => {
        renderView(settingsGiven({ referenceWeights: [11, 13], activityLevels: ['low', 'normal'] }));

        expect(screen.getByRole('textbox', { name: 'Name' })).toHaveProperty('value', 'Cat A');
        expect(screen.getByRole('group', { name: 'Portion size' }).textContent).toContain('80%');
        expect(screen.getByRole('option', { name: '13 lb', selected: true })).toBeDefined();
        expect(screen.getByRole('option', { name: 'normal', selected: true })).toBeDefined();
    });

    it('lists the Reference weights and Activity levels it is given', () => {
        renderView(settingsGiven({ referenceWeights: [9, 11, 13], activityLevels: ['low', 'high'] }));

        expect(optionsOf('Reference weight')).toEqual(['9 lb', '11 lb', '13 lb']);
        expect(optionsOf('Activity level')).toEqual(['low', 'high']);
    });

    it('reports Lower, Raise, the name field, both lists and Back', async () => {
        const settings = settingsGiven({ referenceWeights: [11, 13], activityLevels: ['low', 'normal'] });
        const onBack = vi.fn();
        renderView(settings, { onBack });

        await userEvent.click(screen.getByRole('button', { name: 'Lower the Portion size' }));
        await userEvent.click(screen.getByRole('button', { name: 'Raise the Portion size' }));
        await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'x');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Reference weight' }), '11 lb');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Activity level' }), 'low');
        await userEvent.click(screen.getByRole('button', { name: 'Back' }));

        expect(vi.mocked(settings.handleStepPortionSize).mock.calls).toEqual([['down'], ['up']]);
        expect(settings.handleRename).toHaveBeenCalledWith('Cat Ax');
        expect(settings.handleChooseReferenceWeight).toHaveBeenCalledWith('11');
        expect(settings.handleChooseActivityLevel).toHaveBeenCalledWith('low');
        expect(onBack).toHaveBeenCalledOnce();
    });

    it('names Back plainly and describes the Portion size stepper with its hint', () => {
        renderView(settingsGiven());

        expect(screen.getByRole('button', { name: 'Back' })).toBeDefined();
        expect(screen.getByRole('group', { name: 'Portion size', description: /Royal Canin/ })).toBeDefined();
    });

    it('draws the Suggested portion size with a Use button it reports', async () => {
        const settings = settingsGiven({ suggestion: { status: 'suggested', percent: 107 } });
        renderView(settings);

        await userEvent.click(screen.getByRole('button', { name: 'Use' }));

        expect(screen.getByRole('note').textContent).toContain('107%');
        expect(settings.handleUseSuggestion).toHaveBeenCalledOnce();
    });

    it('draws a note and no Use button for a Measured weight beyond the guide', () => {
        renderView(settingsGiven({ suggestion: { status: 'beyond-guide' } }));

        expect(screen.getByRole('note').textContent).not.toBe('');
        expect(screen.queryByRole('button', { name: 'Use' })).toBeNull();
    });

    const CAUSES: Record<NoSuggestionReason, RegExp> = {
        'no-food': /has a food/,
        'no-program': /does not fit/,
        'no-column': /column is chosen/,
        'no-figure': /figure/,
    };

    it.each(NO_SUGGESTION_REASONS)('draws a note naming its cause, and no Use button, for %s', (reason) => {
        renderView(settingsGiven({ suggestion: { status: 'unavailable', reason } }));

        expect(screen.getByRole('note').textContent).toMatch(CAUSES[reason]);
        expect(screen.queryByRole('button', { name: 'Use' })).toBeNull();
    });

    it('draws a non-empty note, distinct from the others, for every reason', () => {
        const notes = NO_SUGGESTION_REASONS.map((reason) => {
            const { unmount } = renderView(settingsGiven({ suggestion: { status: 'unavailable', reason } }));
            const note = screen.getByRole('note').textContent;
            unmount();
            return note;
        });

        expect(notes.every((note) => note !== null && note !== '')).toBe(true);
        expect(new Set(notes).size).toBe(NO_SUGGESTION_REASONS.length);
    });

    it('draws no suggestion line when there is none', () => {
        renderView(settingsGiven({ suggestion: { status: 'none' } }));

        expect(screen.queryByRole('note')).toBeNull();
    });

    it("draws each food's Guide calories on its line, marking an estimate", () => {
        const guideCalories = [
            { foodId: 'pellets', kcal: 201, isEstimate: false },
            { foodId: 'wet-1', kcal: 152, isEstimate: true },
        ];
        renderView(
            settingsGiven({
                pellets: [{ foodId: 'pellets', name: 'Some Pellets', share: 100, shown: 'none' }],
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

    it('draws the Suggested calorie target in the Whole day group, with a Use button it reports', async () => {
        const target = { status: 'suggested', kcal: 205 } as const;
        const settings = settingsGiven({ calorieSuggestions: { guideCalories: [], target } });
        renderView(settings);
        const wholeDay = within(screen.getByRole('group', { name: 'Whole day' }));

        await userEvent.click(wholeDay.getByRole('button', { name: /Suggested calorie target/ }));

        expect(wholeDay.getByRole('note').textContent).toContain('205 kcal');
        expect(settings.handleUseCalorieSuggestion).toHaveBeenCalledOnce();
    });

    it('asks for a Measured weight in place of a Suggested calorie target', () => {
        renderView(settingsGiven({ calorieSuggestions: { guideCalories: [], target: { status: 'unweighed' } } }));

        expect(screen.getByRole('note').textContent).toMatch(/measured weight/);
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

    it("passes the Pellets group the Cat's Morning share, the ends given and the matching handlers", async () => {
        const settings = settingsGiven({
            pellets: [
                { foodId: 'pellets-1', name: 'Pellets 1', share: 60, shown: 'stepper' },
                { foodId: 'pellets-2', name: 'Pellets 2', share: 40, shown: 'rest' },
            ],
            pelletsToAdd: [aFood({ id: 'other', name: 'Other Pellets' })],
            morningShareEnds: { morning: 'morning end', evening: 'evening end' },
        });
        renderView(settings);

        await userEvent.click(screen.getByRole('button', { name: 'Remove Pellets 2' }));
        await userEvent.click(screen.getByRole('button', { name: 'Raise the Share of Pellets 1' }));
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Add pellets' }), 'Other Pellets');

        const slider = screen.getByRole('slider', { name: 'Morning share', description: /morning end.*evening end/ });
        expect(slider).toHaveProperty('value', '35');
        expect(settings.handleRemovePellets).toHaveBeenCalledWith('pellets-2');
        expect(settings.handleStepShare).toHaveBeenCalledWith('pellets-1', 'up');
        expect(settings.handleAddPellets).toHaveBeenCalledWith('other');
    });

    it('passes the Wet food group the Wet foods and foods to add given, and the matching handlers', async () => {
        const settings = settingsGiven({
            wetFoods: [
                aWetFoodShown({
                    foodId: 'wet-1',
                    name: 'Wet 1',
                    column: 'Weight Loss',
                    columns: ['Weight Loss', 'Post Weight-loss Maintenance'],
                }),
            ],
            wetFoodsToAdd: [aFood({ id: 'other-wet', name: 'Other Wet' })],
        });
        renderView(settings);

        await userEvent.click(screen.getByRole('button', { name: 'Remove Wet 1' }));
        await userEvent.click(screen.getByRole('button', { name: 'More in the evening' }));
        await userEvent.selectOptions(
            screen.getByRole('combobox', { name: 'Guide column' }),
            'Post Weight-loss Maintenance',
        );
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Add wet food' }), 'Other Wet');

        expect(settings.handleRemoveWetFood).toHaveBeenCalledWith('wet-1');
        expect(settings.handleStepCans).toHaveBeenCalledWith({ foodId: 'wet-1', meal: 'evening', direction: 'up' });
        expect(settings.handleChooseColumn).toHaveBeenCalledWith('wet-1', 'Post Weight-loss Maintenance');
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
