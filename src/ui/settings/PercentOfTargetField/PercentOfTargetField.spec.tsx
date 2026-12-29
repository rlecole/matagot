import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PercentOfTargetField } from './PercentOfTargetField';

const field = () => screen.getByRole('textbox', { name: 'Percent of target of Some Pellets' });

const renderField = (percent: number, onChange = vi.fn()) => {
    const { rerender } = render(<PercentOfTargetField name="Some Pellets" percent={percent} onChange={onChange} />);
    // Draws the field again with the percent the screen now gives: of the grams that what was typed set, or of grams
    // changed elsewhere.
    return (shown: number) =>
        rerender(<PercentOfTargetField name="Some Pellets" percent={shown} onChange={onChange} />);
};

describe('PercentOfTargetField', () => {
    it('shows the percent of the Calorie target of the pellet food', () => {
        renderField(84);

        expect(field()).toHaveProperty('value', '84');
    });

    // Grams typed, the Calorie target changed or a Can step each move the percent while the Owner is elsewhere.
    it('follows the percent its grams give when they change while the Owner is not in the field', () => {
        const showPercent = renderField(84);

        showPercent(76);

        expect(field()).toHaveProperty('value', '76');
    });

    it('reports what is typed', async () => {
        const onChange = vi.fn();
        renderField(0, onChange);

        await userEvent.type(field(), '4');

        expect(onChange.mock.calls).toEqual([['04']]);
    });

    it('keeps the percent typed while in the field, then shows the one its rounded grams give once left', async () => {
        const showPercent = renderField(84);

        await userEvent.clear(field());
        await userEvent.type(field(), '30');
        showPercent(29);
        expect(field()).toHaveProperty('value', '30');
        await userEvent.tab();

        expect(field()).toHaveProperty('value', '29');
    });

    it('lets the Owner clear the field to type another percent', async () => {
        const showPercent = renderField(84);

        await userEvent.clear(field());
        showPercent(0);

        expect(field()).toHaveProperty('value', '');
    });

    it('shows the percent set when what is typed is refused', async () => {
        renderField(40);

        await userEvent.type(field(), '.');

        expect(field()).toHaveProperty('value', '40');
    });
});
