import type { Food } from '@/domain/food/food';
import styles from './AddFood.module.css';

interface Props {
    label: string;
    foods: readonly Food[];
    onAdd: (value: string) => void;
}

export function AddFood({ label, foods, onAdd }: Props) {
    return (
        <div>
            <select className={styles.add} aria-label={label} value="" onChange={(event) => onAdd(event.target.value)}>
                <option value="">+ {label}</option>
                {foods.map(({ id, name }) => (
                    <option key={id} value={id}>
                        {name}
                    </option>
                ))}
            </select>
        </div>
    );
}
