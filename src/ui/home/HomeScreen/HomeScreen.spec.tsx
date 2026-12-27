import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HomeScreen } from './HomeScreen';

describe('HomeScreen', () => {
    it('gives the date of the day as weekday, month and day', () => {
        render(<HomeScreen today={new Date(2026, 0, 5)} />);

        expect(screen.getByText('Monday, January 5')).toBeDefined();
    });
});
