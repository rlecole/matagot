import type { GuideCalories } from '@/domain/calorieSuggestions';
import type { Food } from '@/domain/food';
import type { PelletsShown } from '@/domain/pellets';
import { AddFood } from '../AddFood/AddFood';
import { DailyGramsField } from '../DailyGramsField/DailyGramsField';
import { GuideCaloriesLine } from '../GuideCaloriesLine/GuideCaloriesLine';
import { RemoveFood } from '../RemoveFood/RemoveFood';
import { SettingsGroup } from '../SettingsGroup/SettingsGroup';
import styles from './PelletsGroup.module.css';

interface Props {
    pellets: readonly PelletsShown[];
    guideCalories: readonly GuideCalories[];
    pelletsToAdd: readonly Food[];
    onAddPellets: (value: string) => void;
    onRemovePellets: (foodId: string) => void;
    onSetDailyGrams: (foodId: string, text: string) => void;
}

export function PelletsGroup({
    pellets,
    guideCalories,
    pelletsToAdd,
    onAddPellets,
    onRemovePellets,
    onSetDailyGrams,
}: Props) {
    return (
        <SettingsGroup title="Pellets">
            {pellets.map(({ foodId, name, dailyGrams }) => (
                <div key={foodId} role="group" aria-label={name}>
                    <span>
                        {name}
                        <GuideCaloriesLine foodId={foodId} guideCalories={guideCalories} />
                    </span>
                    <span className={styles.right}>
                        <DailyGramsField
                            name={name}
                            grams={dailyGrams}
                            onChange={(text) => onSetDailyGrams(foodId, text)}
                        />
                        <RemoveFood name={name} onRemove={() => onRemovePellets(foodId)} />
                    </span>
                </div>
            ))}
            {pellets.length === 0 && <p className={styles.none}>No pellets: wet food only.</p>}
            <AddFood label="Add pellets" foods={pelletsToAdd} onAdd={onAddPellets} />
        </SettingsGroup>
    );
}
