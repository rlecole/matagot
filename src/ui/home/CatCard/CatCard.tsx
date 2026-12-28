import { useId } from 'react';
import type { CanStep } from '@/domain/cans';
import type { Cat } from '@/domain/cat';
import { percentOfCalorieTarget } from '@/domain/calorieTarget';
import { daysCaloriesOf } from '@/domain/daysCalories';
import type { FoodCatalog } from '@/domain/foodCatalog';
import { mealsServed, type MealsServed } from '@/domain/mealsServed';
import { rationNotice, type RationNotice } from '@/domain/rationNotice';
import { CanSteppers } from '@/ui/common/CanSteppers/CanSteppers';
import { MealTile } from '@/ui/common/MealTile/MealTile';
import { circleColour } from './circleColour';
import styles from './CatCard.module.css';

interface Props {
    cat: Cat;
    position: number;
    catalog: FoodCatalog;
    onEdit: () => void;
    onStepCans: (step: CanStep) => void;
}

interface RationNoticeLineProps {
    notice: RationNotice;
}

function RationNoticeLine({ notice }: RationNoticeLineProps) {
    switch (notice.kind) {
        case 'no-program':
            return (
                <p role="alert" className={`${styles.line} ${styles.err}`}>
                    <b>No ration.</b> &quot;{notice.foodName}&quot; no longer fits the food catalog for this cat. Edit
                    the cat to fix it.
                </p>
            );
        case 'no-food':
            return (
                <p role="status" className={`${styles.line} ${styles.warn}`}>
                    No food chosen yet.
                </p>
            );
    }
}

interface BodyProps {
    meals: MealsServed;
    onStepCans: (step: CanStep) => void;
}

function Body({ meals, onStepCans }: BodyProps) {
    const notice = rationNotice(meals.kind === 'served' ? meals.ration : meals.problem);
    return (
        <>
            {meals.kind === 'served' && (
                <div className={styles.meals}>
                    <MealTile meal="morning" served={meals.morning} />
                    <MealTile meal="evening" served={meals.evening} />
                </div>
            )}
            {meals.kind === 'served' && meals.ration.kind === 'served' && meals.ration.wetFoods.length > 0 && (
                <div className={styles.wetFoods}>
                    {meals.ration.wetFoods.map((wetFood) => (
                        <div key={wetFood.food.id} role="group" aria-label={wetFood.food.name} className={styles.block}>
                            <p className={styles.food}>
                                <b className={styles.label}>Wet food</b> {wetFood.food.name}
                            </p>
                            <CanSteppers
                                quarterCans={wetFood}
                                onStep={(meal, direction) => onStepCans({ foodId: wetFood.food.id, meal, direction })}
                            />
                        </div>
                    ))}
                </div>
            )}
            {notice && <RationNoticeLine notice={notice} />}
        </>
    );
}

export function CatCard({ cat, position, catalog, onEdit, onStepCans }: Props) {
    const nameId = useId();
    const meals = mealsServed(cat, catalog);
    const calories = daysCaloriesOf(cat, catalog);

    return (
        <article className={styles.card} aria-labelledby={nameId}>
            <header className={styles.head}>
                <span
                    className={styles.initial}
                    style={{ background: circleColour(position) }}
                    aria-hidden="true"
                    data-testid="initial"
                >
                    {cat.name.charAt(0).toUpperCase()}
                </span>
                <div className={styles.who}>
                    <h2 id={nameId} className={styles.name}>
                        {cat.name}
                    </h2>
                    <p className={styles.basis} data-testid="basis">
                        {calories !== undefined && `${calories} kcal · `}
                        {calories !== undefined &&
                            cat.calorieTarget !== undefined &&
                            `${percentOfCalorieTarget(calories, cat.calorieTarget)}% of ${cat.calorieTarget} · `}
                        {cat.referenceWeightLb} lb · {cat.activityLevel} activity
                    </p>
                </div>
                <button type="button" className={styles.edit} onClick={onEdit}>
                    Edit
                </button>
            </header>
            <Body meals={meals} onStepCans={onStepCans} />
        </article>
    );
}
