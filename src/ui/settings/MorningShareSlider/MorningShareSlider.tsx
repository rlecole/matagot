import { useId } from 'react';
import { MORNING_SHARE_STEP, type MorningShareEnds } from '@/domain/morningShare';
import { WHOLE_PERCENT } from '@/domain/wholePercent';
import { MEALS } from '@/ui/common/meals';
import styles from './MorningShareSlider.module.css';

interface Props {
    morningShare: number;
    ends: MorningShareEnds;
    onChange: (value: string) => void;
}

export function MorningShareSlider({ morningShare, ends, onChange }: Props) {
    const endsId = useId();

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
                aria-describedby={endsId}
                min={0}
                max={WHOLE_PERCENT}
                step={MORNING_SHARE_STEP}
                value={morningShare}
                onChange={(event) => onChange(event.target.value)}
            />
        </div>
    );
}
