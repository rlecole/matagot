import styles from './UnsavedBar.module.css';

interface Props {
    isSaving: boolean;
    onCancel: () => void;
    onSave: () => void;
}

export function UnsavedBar({ isSaving, onCancel, onSave }: Props) {
    return (
        <section className={styles.bar} aria-label="Unsaved changes">
            <span className={styles.title}>Unsaved changes</span>
            <button type="button" className={styles.button} onClick={onCancel} disabled={isSaving}>
                Cancel
            </button>
            <button type="button" className={`${styles.button} ${styles.save}`} onClick={onSave} disabled={isSaving}>
                Save
            </button>
        </section>
    );
}
