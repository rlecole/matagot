import type { DaysCaloriesShown } from '@/domain/calorieTarget';

interface Props {
    day: DaysCaloriesShown | undefined;
    calorieTarget: number | undefined;
}

// The Day's calories against the Calorie target, worded alike on the card and on the settings screen.
export function DaysCaloriesText({ day, calorieTarget }: Props) {
    return (
        <>
            {day !== undefined && `${day.kcal} kcal`}
            {day?.percentOfTarget !== undefined && ` · ${day.percentOfTarget}% of ${calorieTarget}`}
        </>
    );
}
