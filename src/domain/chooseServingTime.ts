import type { Cat, FoodEaten } from './cat';
import { servingTimeIn } from './servingTime';

// Sets the Serving time of the pellet food or the Wet food asked. Any other value than a Serving time changes nothing.
export const chooseServingTime = (cat: Cat, foodId: string, value: string): Cat | undefined => {
    const servingTime = servingTimeIn(value);
    if (servingTime === undefined) {
        return undefined;
    }
    const chosen = <Eaten extends FoodEaten>(eaten: Eaten): Eaten =>
        eaten.foodId === foodId ? { ...eaten, servingTime } : eaten;
    return { ...cat, pellets: cat.pellets.map(chosen), wetFoods: cat.wetFoods.map(chosen) };
};
