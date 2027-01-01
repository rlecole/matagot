import { isRecord } from '@/domain/isRecord';
import type { SettingsFile } from './settingsFile';

// The same value whatever order its fields were set in, so that equal Settings compare as the same text.
const inFieldOrder = (value: unknown): unknown => {
    if (Array.isArray(value)) {
        return value.map(inFieldOrder);
    }
    if (isRecord(value)) {
        return Object.fromEntries(
            Object.keys(value)
                .sort()
                .map((field) => [field, inFieldOrder(value[field])]),
        );
    }
    return value;
};

// Stepping back to a saved value ends the try-out: values are compared, not which change made them.
export const isTryOut = (shown: SettingsFile, saved: SettingsFile): boolean =>
    JSON.stringify(inFieldOrder(shown)) !== JSON.stringify(inFieldOrder(saved));
