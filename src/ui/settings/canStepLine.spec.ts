import { describe, expect, it } from 'vitest';
import { aCat } from '@/domain/mocks/aCat';
import { aWetFood } from '@/domain/mocks/aWetFood';
import { isCanStepLineShown } from './canStepLine';

describe('isCanStepLineShown', () => {
    it('shows the line for a Cat that eats a Wet food and a pellet food', () => {
        expect(isCanStepLineShown(aCat({ pellets: [{}], wetFoods: [aWetFood()] }))).toBe(true);
    });

    it.each([
        ['Wet food only', aCat({ wetFoods: [aWetFood()] })],
        ['pellet foods only', aCat({ pellets: [{}, { foodId: 'other-pellets' }] })],
        ['no food', aCat()],
    ])('hides the line for a Cat that eats %s', (_case, cat) => {
        expect(isCanStepLineShown(cat)).toBe(false);
    });
});
