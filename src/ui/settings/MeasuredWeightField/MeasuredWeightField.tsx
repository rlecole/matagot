import { useId } from 'react';
import { measuredWeightIn } from '@/domain/measuredWeight';
import { TypedInput } from '../TypedInput/TypedInput';
import styles from './MeasuredWeightField.module.css';

interface Props {
    lb: number | undefined;
    // The look of the screen's other fields.
    inputClassName: string;
    onChange: (text: string) => void;
}

export function MeasuredWeightField({ lb, inputClassName, onChange }: Props) {
    const id = useId();

    return (
        <div>
            <label htmlFor={id}>Measured weight</label>
            <span className={styles.weight}>
                <TypedInput
                    labelling={{ id }}
                    className={`${inputClassName} ${styles.input}`}
                    inputMode="decimal"
                    value={lb?.toString() ?? ''}
                    readsAsValue={(typed) => measuredWeightIn(typed) === lb}
                    onChange={onChange}
                />
                lb
            </span>
        </div>
    );
}
