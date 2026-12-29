// The UI test rules of the React standards, kept out of eslint.config.mjs for its length.
// A UI test acts as a user does: it finds an element on the screen and awaits `userEvent`.
import testingLibrary from 'eslint-plugin-testing-library';

const UI_TEST_FILES = ['**/src/ui/**/*.{test,spec}.{ts,tsx}'];
const HOOK_TEST_FILES = ['**/src/ui/**/use*/use*.{test,spec}.{ts,tsx}'];
const LIBRARIES = ['@testing-library/react', '@testing-library/react-native'];

const FIRE_EVENT_MESSAGE = 'A user never fires a bare event: use `await userEvent.*`.';
const ACT_MESSAGE = "No `act()`: `await userEvent.*` and `findBy*` wait for React. Only a hook's test file may use it.";
const refuse = (importName, message, modules) => modules.map((name) => ({ name, importNames: [importName], message }));
const FIRE_EVENT = refuse('fireEvent', FIRE_EVENT_MESSAGE, LIBRARIES);
const ACT = [
    ...refuse('act', ACT_MESSAGE, [...LIBRARIES, 'react']),
    { name: 'react-dom/test-utils', message: ACT_MESSAGE },
];

export const uiTests = [
    {
        files: UI_TEST_FILES,
        plugins: { 'testing-library': testingLibrary },
        rules: {
            'no-restricted-imports': ['error', { paths: [...FIRE_EVENT, ...ACT] }],
            'testing-library/await-async-events': ['error', { eventModule: 'userEvent' }],
            // Query by role or label through `screen`, never by walking the markup.
            'testing-library/prefer-screen-queries': 'error',
            'testing-library/no-container': 'error',
            'testing-library/no-node-access': 'error',
            'testing-library/no-unnecessary-act': 'error',
        },
    },
    {
        // A hook's test file may wrap fake timers and fake server events in `act()`: no user action drives them.
        // `no-unnecessary-act` still refuses an `act()` around a user action.
        files: HOOK_TEST_FILES,
        rules: { 'no-restricted-imports': ['error', { paths: FIRE_EVENT }] },
    },
];
