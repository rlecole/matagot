import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { aCalorieTargetField } from '../mocks/aCalorieTargetField';
import { aPelletsShown } from '../mocks/aPelletsShown';
import {
    aMorningShareSlider,
    aPelletsGroup,
    aSettingsScreenValues,
    renderSettingsView,
} from './mocks/renderSettingsView';

// The hook's spec owns what it computes; this spec checks only that the Whole day group draws it and reports the
// Owner's taps.

describe('SettingsView, its Whole day group', () => {
    it('passes the Calorie target field its target, its suggestion and its handlers', async () => {
        const calorieTargetField = aCalorieTargetField({
            calorieTarget: 222,
            suggestion: { status: 'suggested', kcal: 205, isEstimate: false },
        });
        renderSettingsView(aSettingsScreenValues({ calorieTargetField }));
        const wholeDay = within(screen.getByRole('group', { name: 'Whole day' }));

        await userEvent.type(wholeDay.getByRole('textbox', { name: 'Calorie target' }), '5');
        await userEvent.click(wholeDay.getByRole('button', { name: /Suggested calorie target/ }));

        expect(wholeDay.getByRole('note').textContent).toContain('205 kcal');
        expect(calorieTargetField.onChange).toHaveBeenCalledWith('2225');
        expect(calorieTargetField.onUseSuggestion).toHaveBeenCalledOnce();
    });

    it.each([
        { case: 'with Pellets', pellets: [aPelletsShown({ foodId: 'pellets-1', name: 'Pellets 1', dailyGrams: 26 })] },
        { case: 'with no Pellets', pellets: [] },
    ])(
        "draws the Morning share slider in the Whole day group for a Cat $case, at the Cat's Morning share",
        ({ pellets }) => {
            renderSettingsView(
                aSettingsScreenValues({
                    pelletsGroup: aPelletsGroup({ pellets }),
                    morningShareSlider: aMorningShareSlider({
                        ends: { morning: 'morning end', evening: 'evening end' },
                    }),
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
        renderSettingsView(aSettingsScreenValues({ morningShareSlider: aMorningShareSlider({ isDisabled: true }) }));

        expect(screen.getByRole('slider', { name: 'Morning share' })).toMatchObject({ value: '35', disabled: true });
    });

    it.each([
        {
            case: 'over the Calorie target',
            day: { kcal: 222, percentOfTarget: 108, calorieTarget: 205 },
            shown: '222 kcal · 108% of 205',
        },
        {
            case: 'at the Calorie target',
            day: { kcal: 144, percentOfTarget: 100, calorieTarget: 144 },
            shown: '144 kcal · 100% of 144',
        },
        { case: 'alone with no Calorie target', day: { kcal: 222 }, shown: '222 kcal' },
        { case: 'not at all for a Cat served nothing', day: undefined, shown: '' },
    ])("words the Day's calories $case, with no warning", ({ day, shown }) => {
        renderSettingsView(aSettingsScreenValues({ day }));

        expect(screen.getByTestId('days-calories').textContent).toBe(shown);
        expect(screen.queryByRole('alert')).toBeNull();
    });
});
