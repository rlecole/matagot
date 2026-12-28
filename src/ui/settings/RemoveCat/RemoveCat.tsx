import { useState } from 'react';
import styles from './RemoveCat.module.css';

interface Props {
    name: string;
    onRemove: () => void;
}

// A Cat is removed only after a second tap, so that one slip of the finger cannot remove it.
export function RemoveCat({ name, onRemove }: Props) {
    const [isConfirming, setIsConfirming] = useState(false);

    if (!isConfirming) {
        return (
            <button type="button" className={styles.remove} onClick={() => setIsConfirming(true)}>
                Remove {name}
            </button>
        );
    }
    return (
        <div role="group" aria-label={`Remove ${name}?`} className={styles.confirm}>
            <p className={styles.question}>Remove {name}?</p>
            <button type="button" className={styles.yes} onClick={onRemove}>
                Yes, remove
            </button>
            <button type="button" onClick={() => setIsConfirming(false)}>
                Keep
            </button>
        </div>
    );
}
