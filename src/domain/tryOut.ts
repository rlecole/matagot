import { isRecord } from './isRecord';
import type { SettingsFile } from './settingsFile';

const isSameValue = (one: unknown, other: unknown): boolean => {
    if (Array.isArray(one) && Array.isArray(other)) {
        return one.length === other.length && one.every((item, index) => isSameValue(item, other[index]));
    }
    if (isRecord(one) && isRecord(other)) {
        const fields = new Set([...Object.keys(one), ...Object.keys(other)]);
        return [...fields].every((field) => isSameValue(one[field], other[field]));
    }
    return one === other;
};

// Stepping back to a saved value ends the try-out: values are compared, not which change made them.
export const isTryOut = (shown: SettingsFile, saved: SettingsFile): boolean => !isSameValue(shown, saved);
