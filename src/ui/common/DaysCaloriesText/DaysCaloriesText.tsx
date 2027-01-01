import type { DaysCaloriesShown } from '@/domain/calories/calorieTarget';

interface Props {
    day: DaysCaloriesShown | undefined;
}

// The Day's calories against the Calorie target, worded alike on the card and on the settings screen.
export function DaysCaloriesText({ day }: Props) {
    return (
        <>
            {day !== undefined && `${day.kcal} kcal`}
            {day?.percentOfTarget !== undefined && ` · ${day.percentOfTarget}% of ${day.calorieTarget}`}
        </>
    );
}
