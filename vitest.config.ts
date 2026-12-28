import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// The level of a test file is in its name. The architecture rules say what each level covers and when it runs.
const SLOW = ['src/**/*.{contract,integration,functional}.spec.{ts,tsx}'];
const LIVE = ['src/**/*.live.spec.ts'];
const UI = ['src/ui/**/*.spec.{ts,tsx}'];
// A hook holds the logic of a screen: the component tests reach it as the unit tests reach a rule.
const HOOKS = 'src/ui/**/use[A-Z]*.{ts,tsx}';
// domain/ and use-cases/ are written test first, so the unit tests reach nearly every line and branch.
export const TEST_FIRST = { lines: 90, functions: 90, branches: 90, statements: 90 };

export default defineConfig({
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    test: {
        restoreMocks: true,
        // Node has a localStorage of its own, which hides the one of the test environment.
        poolOptions: { forks: { execArgv: ['--no-experimental-webstorage'] } },
        coverage: {
            provider: 'v8',
            // Every source file counts, one that no test imports included.
            include: ['src/**/*.{ts,tsx}'],
            exclude: ['**/*.spec.{ts,tsx}', '**/mocks/**', 'src/main.{ts,tsx}'],
            thresholds: { 'src/domain/**': TEST_FIRST, 'src/use-cases/**': TEST_FIRST, [HOOKS]: TEST_FIRST },
        },
        projects: [
            {
                extends: true,
                test: { name: 'unit', include: ['src/**/*.spec.{ts,tsx}'], exclude: [...UI, ...SLOW, ...LIVE] },
            },
            {
                extends: true,
                test: {
                    name: 'component',
                    include: UI,
                    exclude: [...SLOW, ...LIVE],
                    // Only the UI tests pay for a DOM: domain/ and use-cases/ stay in plain Node.
                    environment: 'happy-dom',
                    setupFiles: ['setupTests.console.ts'],
                },
            },
            { extends: true, test: { name: 'integration', include: SLOW } },
            { extends: true, test: { name: 'live', include: LIVE } },
        ],
    },
});
