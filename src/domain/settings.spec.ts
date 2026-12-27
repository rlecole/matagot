import { describe, expectTypeOf, it } from 'vitest';
import type { ActivityLevel, Cat, PelletChoice, Settings, WetFoodChoice } from './settings';

// The Settings file is only types so far: the type checker runs these assertions.
describe('Settings', () => {
    it('holds a format version and an ordered list of Cats', () => {
        expectTypeOf<Settings['formatVersion']>().toEqualTypeOf<number>();
        expectTypeOf<Settings['cats']>().toEqualTypeOf<readonly Cat[]>();
    });

    it('gives each Cat every field of the Settings file, the Measured weight optional', () => {
        expectTypeOf<Cat>().toEqualTypeOf<{
            readonly id: string;
            readonly name: string;
            readonly referenceWeightLb: number;
            readonly measuredWeightLb?: number;
            readonly activityLevel: ActivityLevel;
            readonly portionSizePercent: number;
            readonly morningSharePercent: number;
            readonly pellets: readonly PelletChoice[];
            readonly wetFoods: readonly WetFoodChoice[];
        }>();
        expectTypeOf<ActivityLevel>().toEqualTypeOf<'low' | 'normal' | 'high'>();
        expectTypeOf<PelletChoice>().toEqualTypeOf<{ readonly foodId: string; readonly sharePercent: number }>();
    });

    it('counts a Wet food in quarter-Cans at each Meal, with a guide column only when one is chosen', () => {
        expectTypeOf<WetFoodChoice>().toEqualTypeOf<{
            readonly foodId: string;
            readonly guideColumn?: string;
            readonly morningQuarterCans: number;
            readonly eveningQuarterCans: number;
        }>();
    });
});
