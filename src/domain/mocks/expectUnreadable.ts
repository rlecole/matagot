import { expect } from 'vitest';
import { DomainError } from '../domainError';
import { parseSettingsFile } from '../parseSettingsFile';

// The file is refused, with a message that holds the text given.
export const expectUnreadable = (raw: unknown, message = ''): void => {
    const refusal = parseSettingsFile(raw);
    expect(refusal).toBeInstanceOf(DomainError);
    expect(refusal).toHaveProperty('kind', 'invalid');
    expect(refusal).toHaveProperty('message', expect.stringContaining(message));
};
