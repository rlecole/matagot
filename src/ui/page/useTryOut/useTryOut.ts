import { useState } from 'react';
import type { Cat } from '@/domain/cat';

interface TryOut {
    cats: readonly Cat[];
    isUnsaved: boolean;
    change: (cat: Cat) => void;
    save: () => void;
    cancel: () => void;
}

// Compared by value: a change stepped back by hand leaves nothing to save.
const isSame = (one: readonly Cat[], other: readonly Cat[]): boolean => JSON.stringify(one) === JSON.stringify(other);

export function useTryOut(initial: readonly Cat[]): TryOut {
    const [saved, setSaved] = useState(initial);
    const [cats, setCats] = useState(initial);

    return {
        cats,
        isUnsaved: !isSame(cats, saved),
        change: (changed) => setCats((current) => current.map((cat) => (cat.id === changed.id ? changed : cat))),
        save: () => setSaved(cats),
        cancel: () => setCats(saved),
    };
}
