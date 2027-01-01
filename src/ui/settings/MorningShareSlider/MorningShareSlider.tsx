import { useId } from 'react';
import { MORNING_SHARE_STEP } from '@/domain/ration/morningShare';
import { WHOLE_PERCENT } from '@/domain/wholePercent';
import { MEALS } from '@/ui/common/meals';
import type { MorningShareEnds } from '../morningShareEnds';
import styles from './MorningShareSlider.module.css';

interface Props {
    morningShare: number;
    ends: MorningShareEnds;
    isDisabled: boolean;
    onChange: (value: string) => void;
}

export function MorningShareSlider({ morningShare, ends, isDisabled, onChange }: Props) {
    const endsId = useId();
    const noteId = useId();

    return (
        <div className={styles.morningShare}>
            <div id={endsId} className={styles.ends}>
                <span>
                    <span aria-hidden="true">{MEALS.morning.icon} </span>
                    {MEALS.morning.name} <b>{ends.morning}</b>
                </span>
                <span>
                    <b>{ends.evening}</b> {MEALS.evening.name}
                    <span aria-hidden="true"> {MEALS.evening.icon}</span>
                </span>
            </div>
            <input
                type="range"
                className={styles.slider}
                aria-label="Morning share"
                aria-describedby={isDisabled ? `${endsId} ${noteId}` : endsId}
                min={0}
                max={WHOLE_PERCENT}
                step={MORNING_SHARE_STEP}
                value={morningShare}
                disabled={isDisabled}
                onChange={(event) => onChange(event.target.value)}
            />
            {isDisabled && (
                <p id={noteId} className={styles.note}>
                    No food is served at both Meals, so the Serving times set the split.
                </p>
            )}
        </div>
    );
}
