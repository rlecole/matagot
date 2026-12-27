import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
import { parseFoodCatalog } from '@/domain/foodCatalog';
import shippedCatalog from '@/domain/foodCatalogFile.json';
import { Page } from './Page';

const APP = <h1>The app</h1>;

describe('Page', () => {
    it('shows the app when the food catalog is valid', () => {
        render(<Page catalog={parseFoodCatalog(shippedCatalog)} app={APP} />);

        expect(screen.getByRole('heading', { name: 'The app' })).toBeDefined();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('shows the catalog problem in an alert, and not the app', () => {
        const problem = new DomainError('invalid', 'Food catalog: digestive-care has no name.');

        render(<Page catalog={problem} app={APP} />);

        expect(screen.getByRole('alert').textContent).toBe(problem.message);
        expect(screen.queryByRole('heading', { name: 'The app' })).toBeNull();
    });
});
