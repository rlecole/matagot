import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { useSettingsScreen } from '../useSettingsScreen/useSettingsScreen';
import { MeasuredWeightField } from './MeasuredWeightField';

// Records what is typed through the settings screen's own hook, so the field gets each new weight back.
function Recording({ initial }: { initial?: number }) {
    const [cat, setCat] = useState(aCat({ measuredWeightLb: initial }));
    const { handleSetMeasuredWeight } = useSettingsScreen(cat, [], setCat, vi.fn());
    return <MeasuredWeightField lb={cat.measuredWeightLb} inputClassName="field" onChange={handleSetMeasuredWeight} />;
}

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
