import styles from './UnsavedBar.module.css';

interface Props {
    onCancel: () => void;
    onSave: () => void;
}

export function UnsavedBar({ onCancel, onSave }: Props) {
    return (
        <section className={styles.bar} aria-label="Unsaved changes">
            <span className={styles.title}>Unsaved changes</span>
            <button type="button" className={styles.button} onClick={onCancel}>
                Cancel
            </button>
            <button type="button" className={`${styles.button} ${styles.save}`} onClick={onSave}>
                Save
            </button>
        </section>
    );
}
