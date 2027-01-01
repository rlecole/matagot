import { type ComponentProps, useId } from 'react';
import type { DaysCaloriesShown } from '@/domain/calories/calorieTarget';
import type { Cat } from '@/domain/cat/cat';
import type { MealsServed } from '@/domain/ration/mealsServed';
import { DaysCaloriesText } from '@/ui/common/DaysCaloriesText/DaysCaloriesText';
import { MealTile } from '@/ui/common/MealTile/MealTile';
import { CalorieTargetField } from '../CalorieTargetField/CalorieTargetField';
import { MeasuredWeightField } from '../MeasuredWeightField/MeasuredWeightField';
import { MorningShareSlider } from '../MorningShareSlider/MorningShareSlider';
import { PelletsGroup } from '../PelletsGroup/PelletsGroup';
import { RemoveCat } from '../RemoveCat/RemoveCat';
import { SettingsGroup } from '../SettingsGroup/SettingsGroup';
import { WetFoodGroup } from '../WetFoodGroup/WetFoodGroup';
import styles from './SettingsView.module.css';

interface Props {
    cat: Cat;
    heading: string;
    meals: MealsServed;
    // Undefined for a Cat served nothing.
    day: DaysCaloriesShown | undefined;
    calorieTargetField: ComponentProps<typeof CalorieTargetField>;
    morningShareSlider: ComponentProps<typeof MorningShareSlider>;
    wetFoodGroup: ComponentProps<typeof WetFoodGroup>;
    pelletsGroup: ComponentProps<typeof PelletsGroup>;
    onRename: (name: string) => void;
    onSetMeasuredWeight: (text: string) => void;
    onBack: () => void;
    onRemove: () => void;
}

export function SettingsView({
    cat,
    heading,
    meals,
    day,
    calorieTargetField,
    morningShareSlider,
    wetFoodGroup,
    pelletsGroup,
    onRename,
    onSetMeasuredWeight,
    onBack,
    onRemove,
}: Props) {
    const nameId = useId();

    return (
        <main className={styles.screen}>
            <header className={styles.top}>
                <button type="button" className={styles.back} onClick={onBack}>
                    <span aria-hidden="true">‹ </span>
                    Back
                </button>
            </header>
            <h1 className={styles.title}>{heading}</h1>
            {meals.kind === 'food-left-catalog' ? (
                <p role="alert" className={styles.err}>
                    <b>No ration.</b> &quot;{meals.ration.foodName}&quot; is no longer in the food catalog. Remove it
                    from this cat&apos;s foods.
                </p>
            ) : (
                <div className={styles.meals}>
                    <MealTile meal="morning" served={meals.morning} isSmall />
                    <MealTile meal="evening" served={meals.evening} isSmall />
                </div>
            )}
            <p className={styles.day} data-testid="days-calories">
                <DaysCaloriesText day={day} />
            </p>
            <SettingsGroup title="Whole day">
                <CalorieTargetField {...calorieTargetField} />
                <MorningShareSlider {...morningShareSlider} />
            </SettingsGroup>
            <WetFoodGroup {...wetFoodGroup} />
            <PelletsGroup {...pelletsGroup} />
            <SettingsGroup title="The cat">
                <div>
                    <label htmlFor={nameId}>Name</label>
                    <input
                        id={nameId}
                        className={styles.field}
                        type="text"
                        value={cat.name}
                        onChange={(event) => onRename(event.target.value)}
                    />
                </div>
                <MeasuredWeightField
                    lb={cat.measuredWeightLb}
                    inputClassName={styles.field}
                    onChange={onSetMeasuredWeight}
                />
            </SettingsGroup>
            <RemoveCat name={heading} onRemove={onRemove} />
        </main>
    );
}
