import { inMemorySettingsStore } from './mocks/inMemorySettingsStore';
import { settingsStoreContract } from './mocks/settingsStoreContract';

settingsStoreContract('inMemorySettingsStore', (setup) => {
    const store = inMemorySettingsStore(setup);
    return { store, addFile: store.addFile };
});
