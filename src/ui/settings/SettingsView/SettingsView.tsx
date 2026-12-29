import { useId } from 'react';
import type { Cat } from '@/domain/cat';
import { MealTile } from '@/ui/common/MealTile/MealTile';
import { MeasuredWeightField } from '../MeasuredWeightField/MeasuredWeightField';
import { MorningShareSlider } from '../MorningShareSlider/MorningShareSlider';
import { PelletsGroup } from '../PelletsGroup/PelletsGroup';
import { RemoveCat } from '../RemoveCat/RemoveCat';
import { SettingsGroup } from '../SettingsGroup/SettingsGroup';
import type { SettingsScreenValues } from '../useSettingsScreen/useSettingsScreen';
import { WetFoodGroup } from '../WetFoodGroup/WetFoodGroup';
import styles from './SettingsView.module.css';

interface Props {
    cat: Cat;
    settings: SettingsScreenValues;
    onBack: () => void;
    onRemove: () => void;
}

export function SettingsView({ cat, settings, onBack, onRemove }: Props) {
    const {
        heading,
        meals,
        activityLevels,
        calorieSuggestions,
        foodsCalories,
        handleUseCalorieSuggestion,
        handleSetMeasuredWeight,
        handleSetCalorieTarget,
        handleRename,
        handleChooseActivityLevel,
        pellets,
        pelletsToAdd,
        morningShareEnds,
        handleAddPellets,
        handleRemovePellets,
        handleSetDailyGrams,
        handleSetMorningShare,
        wetFoods,
        wetFoodsToAdd,
        handleAddWetFood,
        handleRemoveWetFood,
        handleChooseColumn,
        handleChooseServingTime,
        handleStepCans,
    } = settings;
    const nameId = useId();
    const activityId = useId();
    const targetId = useId();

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
                    <b>No ration.</b> &quot;{meals.problem.foodName}&quot; is no longer in the food catalog. Remove it
                    from this cat&apos;s foods.
                </p>
            ) : (
                <div className={styles.meals}>
                    <MealTile meal="morning" served={meals.morning} isSmall />
                    <MealTile meal="evening" served={meals.evening} isSmall />
                </div>
            )}
            <SettingsGroup title="Whole day">
                <div>
                    <label htmlFor={targetId}>Calorie target</label>
                    <span className={styles.target}>
                        <input
                            id={targetId}
                            className={`${styles.field} ${styles.kcal}`}
                            type="text"
                            inputMode="numeric"
                            value={cat.calorieTarget ?? ''}
                            onChange={(event) => handleSetCalorieTarget(event.target.value)}
                        />
                        kcal
                    </span>
                </div>
                {calorieSuggestions.target.status === 'suggested' && (
                    <p role="note" className={styles.suggestion}>
                        <span>
                            Royal Canin suggests {calorieSuggestions.target.kcal} kcal
                            {calorieSuggestions.target.isEstimate && ", an estimate beyond a guide's weights,"} for the
                            Measured weight
                        </span>
                        <button
                            type="button"
                            className={styles.use}
                            aria-label="Use the Suggested calorie target"
                            onClick={handleUseCalorieSuggestion}
                        >
                            Use
                        </button>
                    </p>
                )}
                {calorieSuggestions.target.status === 'unweighed' && (
                    <p role="note" className={styles.suggestion}>
                        Add a measured weight for a suggestion
                    </p>
                )}
                {calorieSuggestions.target.status === 'no-guide' && (
                    <p role="note" className={styles.suggestion}>
                        No suggestion: {calorieSuggestions.target.foodName} has no feeding guide
                    </p>
                )}
                <MorningShareSlider
                    morningShare={cat.morningShare}
                    ends={morningShareEnds}
                    onChange={handleSetMorningShare}
                />
            </SettingsGroup>
            <PelletsGroup
                pellets={pellets}
                foodsCalories={foodsCalories}
                guideCalories={calorieSuggestions.guideCalories}
                pelletsToAdd={pelletsToAdd}
                onAddPellets={handleAddPellets}
                onRemovePellets={handleRemovePellets}
                onSetDailyGrams={handleSetDailyGrams}
            />
            <WetFoodGroup
                wetFoods={wetFoods}
                foodsCalories={foodsCalories}
                guideCalories={calorieSuggestions.guideCalories}
                wetFoodsToAdd={wetFoodsToAdd}
                onAddWetFood={handleAddWetFood}
                onRemoveWetFood={handleRemoveWetFood}
                onChooseColumn={handleChooseColumn}
                onChooseServingTime={handleChooseServingTime}
                onStepCans={handleStepCans}
            />
            <SettingsGroup title="The cat">
                <div>
                    <label htmlFor={nameId}>Name</label>
                    <input
                        id={nameId}
                        className={styles.field}
                        type="text"
                        value={cat.name}
                        onChange={(event) => handleRename(event.target.value)}
                    />
                </div>
                <MeasuredWeightField
                    lb={cat.measuredWeightLb}
                    inputClassName={styles.field}
                    onChange={handleSetMeasuredWeight}
                />
                <div>
                    <label htmlFor={activityId}>Activity level</label>
                    <select
                        id={activityId}
                        className={styles.field}
                        value={cat.activityLevel}
                        onChange={(event) => handleChooseActivityLevel(event.target.value)}
                    >
                        {activityLevels.map((level) => (
                            <option key={level} value={level}>
                                {level}
                            </option>
                        ))}
                    </select>
                </div>
            </SettingsGroup>
            <RemoveCat name={heading} onRemove={onRemove} />
        </main>
    );
}
