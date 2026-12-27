import styles from './UnsavedBar.module.css';

interface Props {
    isSaving: boolean;
    // Why the last Save failed: the bar stays, and offers to sign in and save again. None while a Save is under
    // way, so that offer needs no disabling.
    problem: string | undefined;
    onCancel: () => void;
    onSave: () => void;
    onSignInAndSave: () => void;
}

export function UnsavedBar({ isSaving, problem, onCancel, onSave, onSignInAndSave }: Props) {
    return (
        <section className={styles.bar} aria-label="Unsaved changes">
            {problem !== undefined && (
                <div className={styles.problem} role="alert" aria-label="Save failed">
                    <p>{problem}</p>
                    <button type="button" className={styles.save} onClick={onSignInAndSave}>
                        Sign in and try again
                    </button>
                </div>
            )}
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
