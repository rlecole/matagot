import { useId } from 'react';
import type { Cat } from '@/domain/cat/cat';
import { DaysCaloriesText } from '@/ui/common/DaysCaloriesText/DaysCaloriesText';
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
        day,
        calorieSuggestions,
        foodsCalories,
        handleUseCalorieSuggestion,
        handleSetMeasuredWeight,
        handleSetCalorieTarget,
        handleRename,
        pellets,
        pelletsToAdd,
        morningShareEnds,
        isSplitByMorningShare,
        handleAddPellets,
        handleRemovePellets,
        handleSetDailyGrams,
        handleSetPercentOfTarget,
        handleSetMorningShare,
        wetFoods,
        wetFoodsToAdd,
        isCanStepLineShown,
        handleAddWetFood,
        handleRemoveWetFood,
        handleChooseColumn,
        handleChooseServingTime,
        handleStepCans,
    } = settings;
    const nameId = useId();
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
                <div>
                    <label htmlFor={targetId}>Calorie target</label>
                    <span className={styles.target}>
                        <input
                            id={targetId}
                            className={`${styles.field} ${styles.kcal}`}
                            type="text"
                            inputMode="numeric"
                            value={cat.calorieTarget ?? ''}
                            placeholder="Set a target"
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
                    isDisabled={!isSplitByMorningShare}
                    onChange={handleSetMorningShare}
                />
            </SettingsGroup>
            <WetFoodGroup
                wetFoods={wetFoods}
                isCanStepLineShown={isCanStepLineShown}
                foodsCalories={foodsCalories}
                guideCalories={calorieSuggestions.guideCalories}
                wetFoodsToAdd={wetFoodsToAdd}
                onAddWetFood={handleAddWetFood}
                onRemoveWetFood={handleRemoveWetFood}
                onChooseColumn={handleChooseColumn}
                onChooseServingTime={handleChooseServingTime}
                onStepCans={handleStepCans}
            />
            <PelletsGroup
                pellets={pellets}
                foodsCalories={foodsCalories}
                guideCalories={calorieSuggestions.guideCalories}
                pelletsToAdd={pelletsToAdd}
                onAddPellets={handleAddPellets}
                onRemovePellets={handleRemovePellets}
                onSetDailyGrams={handleSetDailyGrams}
                onSetPercentOfTarget={handleSetPercentOfTarget}
                onChooseColumn={handleChooseColumn}
                onChooseServingTime={handleChooseServingTime}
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
            </SettingsGroup>
            <RemoveCat name={heading} onRemove={onRemove} />
        </main>
    );
}
