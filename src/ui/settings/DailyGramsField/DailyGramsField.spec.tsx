import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RecordingScreen } from '../mocks/RecordingScreen';
import { dailyGramsIn } from '../typedText';
import { DailyGramsField } from './DailyGramsField';

const Recording = ({ initial }: { initial: number }) => (
    <RecordingScreen initial={initial} read={dailyGramsIn}>
        {(grams, onChange) => <DailyGramsField name="Some Pellets" grams={grams} onChange={onChange} />}
    </RecordingScreen>
);

const field = () => screen.getByRole('textbox', { name: 'Daily grams of Some Pellets' });

describe('DailyGramsField', () => {
    it('shows the daily grams of the pellet food', () => {
        render(<DailyGramsField name="Some Pellets" grams={52} onChange={vi.fn()} />);

        expect(field()).toHaveProperty('value', '52');
    });

    it('shows 0 for a pellet food at 0 g, as one just added', () => {
        render(<DailyGramsField name="Some Pellets" grams={0} onChange={vi.fn()} />);

        expect(field()).toHaveProperty('value', '0');
    });

    it('lets the Owner clear the field to type other grams', async () => {
        render(<Recording initial={52} />);

        await userEvent.clear(field());
        expect(field()).toHaveProperty('value', '');
        await userEvent.type(field(), '48');

        expect(field()).toHaveProperty('value', '48');
    });

    it('keeps the grams set when what is typed is refused', async () => {
        render(<Recording initial={52} />);

        await userEvent.type(field(), '.');

        expect(field()).toHaveProperty('value', '52');
    });

    it('shows grams changed elsewhere, as by a Can step, over what was typed', async () => {
        const { rerender } = render(<DailyGramsField name="Some Pellets" grams={0} onChange={vi.fn()} />);
        await userEvent.clear(field());
        expect(field()).toHaveProperty('value', '');

        rerender(<DailyGramsField name="Some Pellets" grams={48} onChange={vi.fn()} />);

        expect(field()).toHaveProperty('value', '48');
    });
});
