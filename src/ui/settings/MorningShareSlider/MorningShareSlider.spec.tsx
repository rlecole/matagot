import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MorningShareSlider } from './MorningShareSlider';

const NOTE = 'No food is served at both Meals, so the Serving times set the split.';

const renderSlider = (isDisabled: boolean) =>
    render(
        <MorningShareSlider
            morningShare={35}
            ends={{ morning: 'morning end', evening: 'evening end' }}
            isDisabled={isDisabled}
            onChange={vi.fn()}
        />,
    );

describe('MorningShareSlider', () => {
    it('sets the Morning share in steps of 5%, both ends labelled, with no note', () => {
        renderSlider(false);

        const slider = screen.getByRole('slider', { name: 'Morning share', description: /morning end.*evening end/ });
        expect(slider).toMatchObject({ min: '0', max: '100', step: '5', value: '35', disabled: false });
        expect(screen.queryByText(NOTE)).toBeNull();
    });

    it('greys the slider out at its Morning share, saying under it that the Serving times set the split', () => {
        renderSlider(true);

        const slider = screen.getByRole('slider', { name: 'Morning share', description: new RegExp(NOTE) });
        expect(slider).toMatchObject({ value: '35', disabled: true });
        expect(screen.getByText(NOTE)).toBeDefined();
    });
});
