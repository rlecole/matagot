import { useState } from 'react';

interface Props {
    // The value set, as the field shows it.
    value: string;
    // Whether the text typed reads as the value set: the field then keeps it as it was typed.
    readsAsValue: (typed: string) => boolean;
    onChange: (text: string) => void;
    onBlur?: () => void;
    // The field's id, which its label points to, or the name it is read by when it has no label.
    labelling: { id: string } | { 'aria-label': string };
    className: string;
    inputMode: 'numeric' | 'decimal';
}

// A text field for a figure: what is typed stays while it reads as the value set (an empty field, "10."); once the
// value changes elsewhere, or a keystroke is refused, the field shows the value set.
export function TypedInput({ value, readsAsValue, onChange, labelling, className, inputMode, onBlur }: Props) {
    const [typed, setTyped] = useState(value);

    return (
        <input
            {...labelling}
            className={className}
            type="text"
            inputMode={inputMode}
            value={readsAsValue(typed) ? typed : value}
            onChange={(event) => {
                setTyped(event.target.value);
                onChange(event.target.value);
            }}
            onBlur={onBlur}
        />
    );
}
