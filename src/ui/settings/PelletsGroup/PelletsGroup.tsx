import { useId } from 'react';
import type { GuideCalories } from '@/domain/calorieSuggestions';
import type { Food } from '@/domain/food';
import { MORNING_SHARE_STEP, type MorningShareEnds } from '@/domain/morningShare';
import type { PelletsShown } from '@/domain/shares';
import type { StepDirection } from '@/domain/stepDirection';
import { WHOLE_PERCENT } from '@/domain/wholePercent';
import { MEALS } from '@/ui/common/meals';
import { AddFood } from '../AddFood/AddFood';
import { GuideCaloriesLine } from '../GuideCaloriesLine/GuideCaloriesLine';
import { RemoveFood } from '../RemoveFood/RemoveFood';
import { SettingsGroup } from '../SettingsGroup/SettingsGroup';
import { Stepper } from '../Stepper/Stepper';
import styles from './PelletsGroup.module.css';

interface Props {
    pellets: readonly PelletsShown[];
    guideCalories: readonly GuideCalories[];
    pelletsToAdd: readonly Food[];
    morningShare: number;
    morningShareEnds: MorningShareEnds;
    onAddPellets: (value: string) => void;
    onRemovePellets: (foodId: string) => void;
    onStepShare: (foodId: string, direction: StepDirection) => void;
    onSetMorningShare: (value: string) => void;
}

export function PelletsGroup({
    pellets,
    guideCalories,
    pelletsToAdd,
    morningShare,
    morningShareEnds,
    onAddPellets,
    onRemovePellets,
    onStepShare,
    onSetMorningShare,
}: Props) {
    const endsId = useId();

    return (
        <SettingsGroup title="Pellets">
            {pellets.map(({ foodId, name, share, shown }) => (
                <div key={foodId} role="group" aria-label={name}>
                    <span>
                        {name}
                        <GuideCaloriesLine foodId={foodId} guideCalories={guideCalories} />
                    </span>
                    <span className={styles.right}>
                        {shown === 'stepper' && (
                            <Stepper
                                label={`Share of ${name}`}
                                value={`${share}%`}
                                lowerLabel={`Lower the Share of ${name}`}
                                raiseLabel={`Raise the Share of ${name}`}
                                onStep={(direction) => onStepShare(foodId, direction)}
                            />
                        )}
                        {shown === 'rest' && <span className={styles.rest}>{share}%</span>}
                        <RemoveFood name={name} onRemove={() => onRemovePellets(foodId)} />
                    </span>
                </div>
            ))}
            {pellets.length === 0 ? (
                <p className={styles.none}>No pellets: wet food only.</p>
            ) : (
                <div className={styles.morningShare}>
                    <div id={endsId} className={styles.ends}>
                        <span>
                            <span aria-hidden="true">{MEALS.morning.icon} </span>
                            {MEALS.morning.name} <b>{morningShareEnds.morning}</b>
                        </span>
                        <span>
                            <b>{morningShareEnds.evening}</b> {MEALS.evening.name}
                            <span aria-hidden="true"> {MEALS.evening.icon}</span>
                        </span>
                    </div>
                    <input
                        type="range"
                        className={styles.slider}
                        aria-label="Morning share"
                        aria-describedby={endsId}
                        min={0}
                        max={WHOLE_PERCENT}
                        step={MORNING_SHARE_STEP}
                        value={morningShare}
                        onChange={(event) => onSetMorningShare(event.target.value)}
                    />
                </div>
            )}
            <AddFood label="Add pellets" foods={pelletsToAdd} onAdd={onAddPellets} />
        </SettingsGroup>
    );
}
