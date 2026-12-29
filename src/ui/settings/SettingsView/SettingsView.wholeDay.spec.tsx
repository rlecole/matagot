import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { aPelletsShown } from '@/domain/mocks/aPelletsShown';
import { aSettingsScreenValues, renderSettingsView } from './mocks/renderSettingsView';

// The hook's spec owns what it computes; this spec checks only that the Whole day group draws it and reports the
// Owner's taps.

describe('SettingsView, its Whole day group', () => {
    it('draws the Suggested calorie target in the Whole day group, with a Use button it reports', async () => {
        const target = { status: 'suggested', kcal: 205, isEstimate: false } as const;
        const settings = aSettingsScreenValues({ calorieSuggestions: { guideCalories: [], target } });
        renderSettingsView(settings);
        const wholeDay = within(screen.getByRole('group', { name: 'Whole day' }));

        await userEvent.click(wholeDay.getByRole('button', { name: /Suggested calorie target/ }));

        expect(wholeDay.getByRole('note').textContent).toContain('205 kcal');
        expect(wholeDay.getByRole('note').textContent).not.toMatch(/estimate/);
        expect(settings.handleUseCalorieSuggestion).toHaveBeenCalledOnce();
    });

    it('marks the Suggested calorie target as an estimate, and not the Calorie target field', () => {
        const target = { status: 'suggested', kcal: 152, isEstimate: true } as const;
        renderSettingsView(aSettingsScreenValues({ calorieSuggestions: { guideCalories: [], target } }), {
            calorieTarget: 152,
        });
        const wholeDay = screen.getByRole('group', { name: 'Whole day' });

        expect(within(wholeDay).getByRole('note').textContent).toMatch(/152 kcal\W+an estimate\b/);
        // A count of 1 means the note holds the mark, so the Calorie target field carries none.
        expect(wholeDay.textContent?.match(/estimate/g)).toHaveLength(1);
        expect(within(wholeDay).getByRole('textbox', { name: 'Calorie target' })).toHaveProperty('value', '152');
    });

    it('asks for a Measured weight in place of a Suggested calorie target', () => {
        renderSettingsView(
            aSettingsScreenValues({ calorieSuggestions: { guideCalories: [], target: { status: 'unweighed' } } }),
        );

        expect(screen.getByRole('note').textContent).toMatch(/measured weight/);
        expect(screen.queryByRole('button', { name: /Use/ })).toBeNull();
    });

    it('says in the Whole day group that there is no suggestion, naming the food that has no Feeding guide', () => {
        const target = { status: 'no-guide', foodName: 'Other brand' } as const;
        renderSettingsView(aSettingsScreenValues({ calorieSuggestions: { guideCalories: [], target } }));

        const wholeDay = within(screen.getByRole('group', { name: 'Whole day' }));
        expect(wholeDay.getByRole('note').textContent).toContain('Other brand');
        expect(screen.queryByRole('button', { name: /Use/ })).toBeNull();
    });

    it('draws no suggestion line in the Whole day group when no suggestion is available', () => {
        renderSettingsView(
            aSettingsScreenValues({ calorieSuggestions: { guideCalories: [], target: { status: 'unavailable' } } }),
        );

        expect(within(screen.getByRole('group', { name: 'Whole day' })).queryByRole('note')).toBeNull();
        expect(screen.queryByRole('button', { name: /Use/ })).toBeNull();
    });

    it("shows the Cat's Calorie target in the Whole day group and reports what is typed in it", async () => {
        const settings = aSettingsScreenValues();
        renderSettingsView(settings, { calorieTarget: 222 });
        const wholeDay = screen.getByRole('group', { name: 'Whole day' });
        const field = within(wholeDay).getByRole('textbox', { name: 'Calorie target' });
        expect(field).toHaveProperty('value', '222');

        await userEvent.type(field, '5');

        expect(settings.handleSetCalorieTarget).toHaveBeenCalledWith('2225');
    });

    it('shows an empty Calorie target field reading "Set a target" for a Cat with none', () => {
        renderSettingsView(aSettingsScreenValues());

        expect(screen.getByRole('textbox', { name: 'Calorie target' })).toMatchObject({
            value: '',
            placeholder: 'Set a target',
        });
    });

    it.each([
        { case: 'with Pellets', pellets: [aPelletsShown({ foodId: 'pellets-1', name: 'Pellets 1', dailyGrams: 26 })] },
        { case: 'with no Pellets', pellets: [] },
    ])(
        "draws the Morning share slider in the Whole day group for a Cat $case, at the Cat's Morning share",
        ({ pellets }) => {
            renderSettingsView(
                aSettingsScreenValues({
                    pellets,
                    morningShareEnds: { morning: 'morning end', evening: 'evening end' },
                }),
            );

            const wholeDay = within(screen.getByRole('group', { name: 'Whole day' }));
            const slider = wholeDay.getByRole('slider', {
                name: 'Morning share',
                description: /morning end.*evening end/,
            });
            expect(slider).toMatchObject({ value: '35', disabled: false });
        },
    );

    it('greys the Morning share slider out when the Serving times set the split', () => {
        renderSettingsView(aSettingsScreenValues({ isSplitByMorningShare: false }));

        expect(screen.getByRole('slider', { name: 'Morning share' })).toMatchObject({ value: '35', disabled: true });
    });

    it.each([
        {
            case: 'over the Calorie target',
            day: { kcal: 222, percentOfTarget: 108 },
            target: 205,
            shown: '222 kcal · 108% of 205',
        },
        {
            case: 'at the Calorie target',
            day: { kcal: 144, percentOfTarget: 100 },
            target: 144,
            shown: '144 kcal · 100% of 144',
        },
        { case: 'alone with no Calorie target', day: { kcal: 222 }, target: undefined, shown: '222 kcal' },
        { case: 'not at all for a Cat served nothing', day: undefined, target: undefined, shown: '' },
    ])("words the Day's calories $case, with no warning", ({ day, target, shown }) => {
        renderSettingsView(aSettingsScreenValues({ day }), { calorieTarget: target });

        expect(screen.getByTestId('days-calories').textContent).toBe(shown);
        expect(screen.queryByRole('alert')).toBeNull();
    });
});
