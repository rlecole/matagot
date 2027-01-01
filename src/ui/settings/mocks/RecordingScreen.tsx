import { useState, type ReactNode } from 'react';

interface Props<Value> {
    initial: Value;
    // Reads the text typed into the value it sets, or 'refused'.
    read: (text: string) => Value | 'refused';
    children: (value: Value, onChange: (text: string) => void) => ReactNode;
}

// Records what is typed as the settings screen does, so the field gets each new value back and keeps the one it had
// when what is typed is refused.
export function RecordingScreen<Value>({ initial, read, children }: Props<Value>) {
    const [value, setValue] = useState(initial);
    const handleChange = (text: string) => {
        const typed = read(text);
        setValue((current) => (typed === 'refused' ? current : typed));
    };
    return children(value, handleChange);
}
