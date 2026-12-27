import { afterEach, vi } from 'vitest';
import { driveSettingsStore } from '@/infrastructure/google/driveSettingsStore';
import { standInDrive } from '@/infrastructure/google/mocks/standInDrive';
import { inMemorySettingsStore } from './mocks/inMemorySettingsStore';
import { settingsStoreContract, type StoreUnderTest } from './mocks/settingsStoreContract';

afterEach(() => {
    vi.unstubAllGlobals();
});

settingsStoreContract('inMemorySettingsStore', (setup) => {
    const store = inMemorySettingsStore(setup);
    return { store, addFile: store.addFile };
});

settingsStoreContract('driveSettingsStore', ({ files = [], failure }) => {
    const drive = standInDrive({ token: 'token-1' });
    const addFile: StoreUnderTest['addFile'] = ({ modifiedAt, content }) => {
        drive.addFile({
            modifiedTime: modifiedAt,
            content: content === 'unreadable' ? '{ "formatVersion": 1, "cats": ' : JSON.stringify(content),
        });
    };
    files.forEach(addFile);
    const cutOff = (): Promise<Response> => Promise.reject(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', failure === 'upstream' ? cutOff : drive.fetch);
    // Drive answers an expired token as it answers a wrong one.
    const store = driveSettingsStore(() => (failure === 'unauthenticated' ? 'expired-token' : 'token-1'));
    return { store, addFile };
});
