import type { Cat } from './cat';
import { servingTimeIn } from './servingTime';

// Any other value than a Serving time changes nothing.
export const chooseServingTime = (cat: Cat, foodId: string, value: string): Cat | undefined => {
    const servingTime = servingTimeIn(value);
    if (servingTime === undefined) {
        return undefined;
    }
    return {
        ...cat,
        wetFoods: cat.wetFoods.map((wetFood) => (wetFood.foodId === foodId ? { ...wetFood, servingTime } : wetFood)),
    };
};
