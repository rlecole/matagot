import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import shippedCatalog from '@/domain/foodCatalogFile.json';
import { Page } from './Page';

describe('Page', () => {
    it('opens on the page when the food catalog is valid', () => {
        render(<Page catalogFile={shippedCatalog} />);

        expect(screen.getByRole('heading', { name: 'Matagot' })).toBeDefined();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('shows what is wrong, and no page, when the food catalog is not valid', () => {
        render(<Page catalogFile={{ foods: [{ id: 'digestive-care', name: 'Digestive Care', kind: 'dry' }] }} />);

        expect(screen.getByRole('alert').textContent).toMatch(/digestive-care/);
        expect(screen.queryByRole('heading', { name: 'Matagot' })).toBeNull();
    });
});
