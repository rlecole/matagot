import { describe, expect, it } from 'vitest';
import { circleColour } from './circleColour';

describe('circleColour', () => {
    it('gives each position its own hue, the same lightness and saturation, and wraps around the colour wheel', () => {
        expect([0, 1, 3].map(circleColour)).toEqual(['hsl(18 62% 52%)', 'hsl(155 62% 52%)', 'hsl(69 62% 52%)']);
    });
});
