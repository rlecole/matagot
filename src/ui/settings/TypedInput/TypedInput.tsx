import { useState } from 'react';

interface Props {
    // The value set, as the field shows it.
    value: string;
    // Whether the text typed reads as the value set: the field then keeps it as it was typed.
    isReadAsValue: (typed: string) => boolean;
    onChange: (text: string) => void;
    id?: string;
    ariaLabel?: string;
    className: string;
    inputMode: 'numeric' | 'decimal';
}

// A text field for a figure: what is typed stays while it reads as the value set (an empty field, "10."); once the
// value changes elsewhere, or a keystroke is refused, the field shows the value set.
export function TypedInput({ value, isReadAsValue, onChange, id, ariaLabel, className, inputMode }: Props) {
    const [typed, setTyped] = useState(value);

    return (
        <input
            id={id}
            aria-label={ariaLabel}
            className={className}
            type="text"
            inputMode={inputMode}
            value={isReadAsValue(typed) ? typed : value}
            onChange={(event) => {
                setTyped(event.target.value);
                onChange(event.target.value);
            }}
        />
    );
}
