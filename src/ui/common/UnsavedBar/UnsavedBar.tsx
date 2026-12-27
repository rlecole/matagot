import styles from './UnsavedBar.module.css';

interface Props {
    onSave: () => void;
    onCancel: () => void;
}

export function UnsavedBar({ onSave, onCancel }: Props) {
    return (
        <aside className={styles.bar} aria-label="Unsaved changes">
            <span className={styles.label}>Unsaved changes</span>
            <button type="button" className={styles.cancel} onClick={onCancel}>
                Cancel
            </button>
            <button type="button" className={styles.save} onClick={onSave}>
                Save
            </button>
        </aside>
    );
}
