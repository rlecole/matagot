import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CalorieTargetField } from './CalorieTargetField';

// The hook's spec owns what a typed target and Use change; this spec checks that the field draws and reports them.

const renderField = (fields: Partial<ComponentProps<typeof CalorieTargetField>> = {}) =>
    render(
        <CalorieTargetField
            calorieTarget={undefined}
            suggestion={{ status: 'unavailable' }}
            onChange={vi.fn()}
            onUseSuggestion={vi.fn()}
            {...fields}
        />,
    );

const field = () => screen.getByRole('textbox', { name: 'Calorie target' });

describe('CalorieTargetField', () => {
    it("shows the Cat's Calorie target and reports what is typed in it", async () => {
        const onChange = vi.fn();
        renderField({ calorieTarget: 222, onChange });
        expect(field()).toHaveProperty('value', '222');

        await userEvent.type(field(), '5');

        expect(onChange.mock.calls).toEqual([['2225']]);
    });

    it('shows an empty field reading "Set a target" for a Cat with none', () => {
        renderField();

        expect(field()).toMatchObject({ value: '', placeholder: 'Set a target' });
    });

    it('draws the Suggested calorie target, with a Use button it reports', async () => {
        const onUseSuggestion = vi.fn();
        renderField({ suggestion: { status: 'suggested', kcal: 205, isEstimate: false }, onUseSuggestion });

        await userEvent.click(screen.getByRole('button', { name: /Suggested calorie target/ }));

        expect(screen.getByRole('note').textContent).toContain('205 kcal');
        expect(screen.getByRole('note').textContent).not.toMatch(/estimate/);
        expect(onUseSuggestion).toHaveBeenCalledOnce();
    });

    it('marks the Suggested calorie target as an estimate, and not the Calorie target', () => {
        renderField({ calorieTarget: 152, suggestion: { status: 'suggested', kcal: 152, isEstimate: true } });

        expect(screen.getByRole('note').textContent).toMatch(/152 kcal\W+an estimate\b/);
        expect(screen.getAllByText(/estimate/)).toHaveLength(1);
        expect(field()).toHaveProperty('value', '152');
    });

    it('asks for a Measured weight in place of a Suggested calorie target', () => {
        renderField({ suggestion: { status: 'unweighed' } });

        expect(screen.getByRole('note').textContent).toMatch(/measured weight/);
        expect(screen.queryByRole('button', { name: /Use/ })).toBeNull();
    });

    it('says that there is no suggestion, naming the food that has no Feeding guide', () => {
        renderField({ suggestion: { status: 'no-guide', foodName: 'Other brand' } });

        expect(screen.getByRole('note').textContent).toContain('Other brand');
        expect(screen.queryByRole('button', { name: /Use/ })).toBeNull();
    });

    it('draws no suggestion line when no suggestion is available', () => {
        renderField({ suggestion: { status: 'unavailable' } });

        expect(screen.queryByRole('note')).toBeNull();
        expect(screen.queryByRole('button', { name: /Use/ })).toBeNull();
    });
});
