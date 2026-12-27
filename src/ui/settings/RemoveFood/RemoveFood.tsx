import styles from './RemoveFood.module.css';

interface Props {
    name: string;
    onRemove: () => void;
}

export function RemoveFood({ name, onRemove }: Props) {
    return (
        <button type="button" className={styles.remove} aria-label={`Remove ${name}`} onClick={onRemove}>
            ×
        </button>
    );
}
