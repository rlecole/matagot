import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RecordingScreen } from '../mocks/RecordingScreen';
import { measuredWeightIn } from '../typedText';
import { MeasuredWeightField } from './MeasuredWeightField';

const Recording = ({ initial }: { initial?: number }) => (
    <RecordingScreen initial={initial} read={measuredWeightIn}>
        {(lb, onChange) => <MeasuredWeightField lb={lb} inputClassName="field" onChange={onChange} />}
    </RecordingScreen>
);

const field = () => screen.getByRole('textbox', { name: 'Measured weight' });

describe('MeasuredWeightField', () => {
    it('shows the Measured weight recorded, or nothing when there is none', () => {
        const { rerender } = render(<MeasuredWeightField lb={10.4} inputClassName="field" onChange={vi.fn()} />);
        expect(field()).toHaveProperty('value', '10.4');

        rerender(<MeasuredWeightField lb={undefined} inputClassName="field" onChange={vi.fn()} />);
        expect(field()).toHaveProperty('value', '');
    });

    it('keeps the point typed before its decimal', async () => {
        render(<Recording />);

        await userEvent.type(field(), '10.');

        expect(field()).toHaveProperty('value', '10.');
    });

    it('takes a decimal typed with a comma, key by key', async () => {
        render(<Recording />);

        await userEvent.type(field(), '10,4');

        expect(field()).toHaveProperty('value', '10,4');
    });

    it('keeps the weight recorded when what is typed is refused', async () => {
        render(<Recording initial={10.4} />);

        await userEvent.type(field(), '5');

        expect(field()).toHaveProperty('value', '10.4');
    });

    it('shows a weight changed elsewhere, as by Cancel, over what was typed', async () => {
        const { rerender } = render(<MeasuredWeightField lb={10} inputClassName="field" onChange={vi.fn()} />);
        await userEvent.type(field(), '.');

        rerender(<MeasuredWeightField lb={undefined} inputClassName="field" onChange={vi.fn()} />);

        expect(field()).toHaveProperty('value', '');
    });
});
