import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RemoveCat } from './RemoveCat';

describe('RemoveCat', () => {
    it('reports the removal only once the Owner confirms it', async () => {
        const onRemove = vi.fn();
        render(<RemoveCat name="Cat A" onRemove={onRemove} />);

        await userEvent.click(screen.getByRole('button', { name: 'Remove Cat A' }));
        expect(onRemove).not.toHaveBeenCalled();
        await userEvent.click(screen.getByRole('button', { name: 'Yes, remove' }));

        expect(onRemove).toHaveBeenCalledOnce();
    });

    it('reports nothing and offers Remove again when the Owner keeps the Cat', async () => {
        const onRemove = vi.fn();
        render(<RemoveCat name="Cat A" onRemove={onRemove} />);
        await userEvent.click(screen.getByRole('button', { name: 'Remove Cat A' }));

        await userEvent.click(screen.getByRole('button', { name: 'Keep' }));

        expect(onRemove).not.toHaveBeenCalled();
        expect(screen.queryByRole('button', { name: 'Yes, remove' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Remove Cat A' })).toBeDefined();
    });
});
