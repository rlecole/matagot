import { afterEach, vi } from 'vitest';
import { driveSettingsStore } from '@/infrastructure/google/driveSettingsStore';
import { standInDrive } from '@/infrastructure/google/mocks/standInDrive';
import { type AddFile, memorySettingsStore } from '@/infrastructure/memory/memorySettingsStore';
import { settingsStoreContract } from './mocks/settingsStoreContract';

// The text a Drive file holds: Settings, or what another program may have left in their place.
const driveText = (content: Parameters<AddFile>[0]['content']): string => {
    if (content === 'unreadable') {
        return '{ "formatVersion": 1, "cats": ';
    }
    return content === 'not Settings' ? '{ "formatVersion": 1, "cats": [{}] }' : JSON.stringify(content);
};

afterEach(() => {
    vi.unstubAllGlobals();
});

settingsStoreContract('memorySettingsStore', (setup) => {
    const store = memorySettingsStore(setup);
    return { store, addFile: store.addFile };
});

settingsStoreContract('driveSettingsStore', ({ files = [], failure }) => {
    const drive = standInDrive({ token: 'token-1' });
    const addFile: AddFile = ({ modifiedAt, content }) => {
        drive.addFile({
            modifiedTime: modifiedAt,
            content: driveText(content),
        });
    };
    files.forEach(addFile);
    const cutOff = (): Promise<Response> => Promise.reject(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', failure === 'upstream' ? cutOff : drive.fetch);
    // Drive answers an expired token as it answers a wrong one.
    const store = driveSettingsStore(() => (failure === 'unauthenticated' ? 'expired-token' : 'token-1'));
    return { store, addFile };
});
