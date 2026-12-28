import { useId } from 'react';
import type { Cat } from '@/domain/cat';
import type { NoSuggestionReason } from '@/domain/suggestedPortionSize';
import { MealTile } from '@/ui/common/MealTile/MealTile';
import { MeasuredWeightField } from '../MeasuredWeightField/MeasuredWeightField';
import { PelletsGroup } from '../PelletsGroup/PelletsGroup';
import { RemoveCat } from '../RemoveCat/RemoveCat';
import { SettingsGroup } from '../SettingsGroup/SettingsGroup';
import { Stepper } from '../Stepper/Stepper';
import type { SettingsScreenValues } from '../useSettingsScreen/useSettingsScreen';
import { WetFoodGroup } from '../WetFoodGroup/WetFoodGroup';
import styles from './SettingsView.module.css';

const WHY_NO_SUGGESTION: Record<NoSuggestionReason, string> = {
    'no-food': 'No suggestion until the cat has a food.',
    'no-program': 'No suggestion: one of its foods does not fit this cat.',
    'no-column': 'No suggestion until a guide column is chosen for each wet food.',
    'no-figure': 'No suggestion: the guide has no figure for this weight in a column its foods use.',
};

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
        referenceWeights,
        activityLevels,
        suggestion,
        calorieSuggestions,
        handleStepPortionSize,
        handleUseSuggestion,
        handleUseCalorieSuggestion,
        handleSetMeasuredWeight,
        handleSetCalorieTarget,
        handleRename,
        handleChooseReferenceWeight,
        handleChooseActivityLevel,
        pellets,
        pelletsToAdd,
        morningShareEnds,
        handleAddPellets,
        handleRemovePellets,
        handleStepShare,
        handleSetMorningShare,
        wetFoods,
        wetFoodsToAdd,
        handleAddWetFood,
        handleRemoveWetFood,
        handleChooseColumn,
        handleStepCans,
    } = settings;
    const hintId = useId();
    const nameId = useId();
    const weightId = useId();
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
            {meals.kind === 'no-program' ? (
                <p role="alert" className={styles.err}>
                    <b>No ration.</b> &quot;{meals.problem.foodName}&quot; does not fit this cat. Change its weight,
                    activity level or foods.
                </p>
            ) : (
                <div className={styles.meals}>
                    <MealTile meal="morning" served={meals.morning} isSmall />
                    <MealTile meal="evening" served={meals.evening} isSmall />
                </div>
            )}
            <SettingsGroup title="Whole day">
                <div>
                    <span>
                        Portion size
                        <br />
                        <span id={hintId} className={styles.hint}>
                            100% = Royal Canin&apos;s recommendation
                        </span>
                    </span>
                    <Stepper
                        label="Portion size"
                        value={`${cat.portionSize}%`}
                        lowerLabel="Lower the Portion size"
                        raiseLabel="Raise the Portion size"
                        describedBy={hintId}
                        onStep={handleStepPortionSize}
                    />
                </div>
                {suggestion.status === 'suggested' && (
                    <p role="note" className={styles.suggestion}>
                        <span>Royal Canin suggests {suggestion.percent}% for the Measured weight</span>
                        <button type="button" className={styles.use} onClick={handleUseSuggestion}>
                            Use
                        </button>
                    </p>
                )}
                {suggestion.status === 'beyond-guide' && (
                    <p role="note" className={styles.suggestion}>
                        The Measured weight is beyond Royal Canin&apos;s guide: no suggestion.
                    </p>
                )}
                {suggestion.status === 'unavailable' && (
                    <p role="note" className={styles.suggestion}>
                        {WHY_NO_SUGGESTION[suggestion.reason]}
                    </p>
                )}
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
                        <span>Royal Canin suggests {calorieSuggestions.target.kcal} kcal for the Measured weight</span>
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
            </SettingsGroup>
            <PelletsGroup
                pellets={pellets}
                guideCalories={calorieSuggestions.guideCalories}
                pelletsToAdd={pelletsToAdd}
                morningShare={cat.morningShare}
                morningShareEnds={morningShareEnds}
                onAddPellets={handleAddPellets}
                onRemovePellets={handleRemovePellets}
                onStepShare={handleStepShare}
                onSetMorningShare={handleSetMorningShare}
            />
            <WetFoodGroup
                wetFoods={wetFoods}
                guideCalories={calorieSuggestions.guideCalories}
                wetFoodsToAdd={wetFoodsToAdd}
                onAddWetFood={handleAddWetFood}
                onRemoveWetFood={handleRemoveWetFood}
                onChooseColumn={handleChooseColumn}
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
                <div>
                    <label htmlFor={weightId}>Reference weight</label>
                    <select
                        id={weightId}
                        className={styles.field}
                        value={cat.referenceWeightLb}
                        onChange={(event) => handleChooseReferenceWeight(event.target.value)}
                    >
                        {referenceWeights.map((lb) => (
                            <option key={lb} value={lb}>
                                {lb} lb
                            </option>
                        ))}
                    </select>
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
