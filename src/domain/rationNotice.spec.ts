import { describe, expect, it } from 'vitest';
import { aServedRation } from './mocks/aServedRation';
import { aFood } from './mocks/aFood';
import { NoProgram } from './noProgram';
import { rationNotice } from './rationNotice';

const WET_FOOD = aFood({ id: 'wet-food', kind: 'wet' });
const twoQuarterCans = [{ food: WET_FOOD, morningQuarterCans: 1, eveningQuarterCans: 1 }];

describe('rationNotice', () => {
    it('names the food when the Ration is refused for it', () => {
        expect(rationNotice(new NoProgram('Some Pellets'))).toEqual({ kind: 'no-program', foodName: 'Some Pellets' });
    });

    it('says no food is chosen for a Cat with no food', () => {
        expect(rationNotice({ kind: 'no-food' })).toEqual({ kind: 'no-food' });
    });

    it('says nothing for a day with Pellets within target', () => {
        expect(rationNotice(aServedRation())).toBeUndefined();
    });

    it("warns with the Day's percentage when the day is Over target", () => {
        const ration = aServedRation({ isOverTarget: true, dayPercentage: 120 });

        expect(rationNotice(ration)).toEqual({ kind: 'over-target', dayPercentage: 120 });
    });

    it("gives the Day's percentage and the Nearest Can count for a Cat with no Pellets", () => {
        const ration = aServedRation({
            pellets: [],
            wetFoods: twoQuarterCans,
            dayPercentage: 50,
            nearestCanCount: { quarterCans: 3, dayPercentage: 75 },
        });

        expect(rationNotice(ration)).toEqual({
            kind: 'no-pellets',
            dayPercentage: 50,
            nearestCanCount: { quarterCans: 3, dayPercentage: 75, isWhatIsSet: false },
        });
    });

    it('says the Nearest Can count is what is set when the Cans of the day match it', () => {
        const ration = aServedRation({
            pellets: [],
            wetFoods: twoQuarterCans,
            nearestCanCount: { quarterCans: 2, dayPercentage: 50 },
        });

        expect(rationNotice(ration)).toMatchObject({ nearestCanCount: { isWhatIsSet: true } });
    });

    it("gives only the Day's percentage for a Cat with no Pellets and no Nearest Can count", () => {
        const ration = aServedRation({ pellets: [], wetFoods: twoQuarterCans, dayPercentage: 50 });

        expect(rationNotice(ration)).toEqual({ kind: 'no-pellets', dayPercentage: 50 });
    });

    it('speaks of no Pellets rather than Over target for a Cat with no Pellets', () => {
        const ration = aServedRation({ pellets: [], isOverTarget: true, dayPercentage: 120 });

        expect(rationNotice(ration)).toMatchObject({ kind: 'no-pellets' });
    });
});
