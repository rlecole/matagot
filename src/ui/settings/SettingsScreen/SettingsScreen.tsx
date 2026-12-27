import { useId } from 'react';
import type { Cat } from '@/domain/cat';
import type { FoodCatalog } from '@/domain/foodCatalog';
import { MealTile } from '@/ui/common/MealTile/MealTile';
import { useSettingsScreen } from '../useSettingsScreen/useSettingsScreen';
import styles from './SettingsScreen.module.css';

interface Props {
    cat: Cat;
    catalog: FoodCatalog;
    onChange: (cat: Cat) => void;
    onBack: () => void;
}

export function SettingsScreen({ cat, catalog, onChange, onBack }: Props) {
    const {
        meals,
        referenceWeights,
        activityLevels,
        handleStepPortionSize,
        handleRename,
        handleChooseReferenceWeight,
        handleChooseActivityLevel,
    } = useSettingsScreen(cat, catalog, onChange);
    const hintId = useId();
    const nameId = useId();
    const weightId = useId();
    const activityId = useId();

    return (
        <main className={styles.screen}>
            <header className={styles.top}>
                <button type="button" className={styles.back} onClick={onBack}>
                    <span aria-hidden="true">‹ </span>
                    Back
                </button>
            </header>
            <h1 className={styles.title}>{cat.name}</h1>
            {meals.kind === 'no-program' ? (
                <p role="alert" className={styles.err}>
                    <b>No ration.</b> &quot;{meals.foodName}&quot; does not fit this cat. Change its weight, activity
                    level or foods.
                </p>
            ) : (
                <div className={styles.meals}>
                    <MealTile meal="morning" served={meals.morning} isSmall />
                    <MealTile meal="evening" served={meals.evening} isSmall />
                </div>
            )}
            <section>
                <h2 className={styles.group}>Whole day</h2>
                <div className={styles.rows}>
                    <div className={styles.row}>
                        <span>
                            Portion size
                            <br />
                            <span id={hintId} className={styles.hint}>
                                100% = Royal Canin&apos;s recommendation
                            </span>
                        </span>
                        <span
                            role="group"
                            aria-label="Portion size"
                            aria-describedby={hintId}
                            className={styles.stepper}
                        >
                            <button
                                type="button"
                                className={styles.round}
                                aria-label="Lower the Portion size"
                                onClick={() => handleStepPortionSize('down')}
                            >
                                −
                            </button>
                            <output className={styles.value}>{cat.portionSize}%</output>
                            <button
                                type="button"
                                className={styles.round}
                                aria-label="Raise the Portion size"
                                onClick={() => handleStepPortionSize('up')}
                            >
                                +
                            </button>
                        </span>
                    </div>
                </div>
            </section>
            <section>
                <h2 className={styles.group}>The cat</h2>
                <div className={styles.rows}>
                    <div className={styles.row}>
                        <label htmlFor={nameId}>Name</label>
                        <input
                            id={nameId}
                            className={styles.field}
                            type="text"
                            value={cat.name}
                            onChange={(event) => handleRename(event.target.value)}
                        />
                    </div>
                    <div className={styles.row}>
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
                    <div className={styles.row}>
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
                </div>
            </section>
        </main>
    );
}
