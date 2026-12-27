import styles from './UnsavedBar.module.css';

interface Props {
    onCancel: () => void;
}

export function UnsavedBar({ onCancel }: Props) {
    return (
        <section className={styles.bar} aria-label="Unsaved changes">
            <span className={styles.title}>Unsaved changes</span>
            <button type="button" className={styles.button} onClick={onCancel}>
                Cancel
            </button>
        </section>
    );
}
