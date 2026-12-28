// Outside data is unknown until parsed: this guard lets a parser read its fields by name.
export const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);
