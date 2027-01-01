import { expect } from 'vitest';
import { parseSettingsFile } from '@/domain/settingsFile/parseSettingsFile';
import { DomainError } from '../domainError';

// The file is refused, with a message that holds the text given.
export const expectUnreadable = (raw: unknown, message = ''): void => {
    const refusal = parseSettingsFile(raw);
    expect(refusal).toBeInstanceOf(DomainError);
    expect(refusal).toHaveProperty('kind', 'invalid');
    expect(refusal).toHaveProperty('message', expect.stringContaining(message));
};
