import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DomainError } from '@/domain/domainError';
import type { FoodCatalog } from '@/domain/food/foodCatalog';
import { aFood } from '@/domain/mocks/aFood';
import { Page } from './Page';

const app = (catalog: FoodCatalog) => <h1>The app, with {catalog.map(({ name }) => name).join(', ')}</h1>;

describe('Page', () => {
    it('shows the app, given the food catalog, when the catalog is valid', () => {
        render(<Page catalog={[aFood({ name: 'Some Pellets' })]} app={app} />);

        expect(screen.getByRole('heading', { name: 'The app, with Some Pellets' })).toBeDefined();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('shows the catalog problem in an alert, and not the app', () => {
        const problem = new DomainError('invalid', 'Food catalog: digestive-care has no name.');

        render(<Page catalog={problem} app={app} />);

        expect(screen.getByRole('alert').textContent).toBe(problem.message);
        expect(screen.queryByRole('heading')).toBeNull();
    });
});
