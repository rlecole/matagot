// The four layers of the architecture rules, and what each may import.
// The paths cover a single app (src/) and a monorepo (apps/<name>/src/).
const SRC = '(?:^|/)src/';
const DOMAIN = `${SRC}domain/`;
const USE_CASES = `${SRC}use-cases/`;
const INFRASTRUCTURE = `${SRC}infrastructure/`;
const UI = `${SRC}ui/`;
const API = `${SRC}api/`;
const MAIN = `${SRC}main\\.tsx?$`;

const TEST_FILE = '\\.(test|spec)\\.[jt]sx?$';
const TEST_CODE = [TEST_FILE, '(^|/)(test|e2e)/', '(^|/)mocks/', '(^|/)setupTests\\.ts$'];
const CONFIG = '(^|/)(vite|vitest|jest)\\.config\\.[cm]?[jt]s$';
const IO_MODULES = '^(node:)?(fs|fs/promises|child_process|http|https|net|os)$';
const FRAMEWORKS = '(^|/)node_modules/(react|react-dom|react-native|expo[^/]*|express)/';

const forbid = (name, comment, from, to) => ({ name, severity: 'error', comment, from, to });

module.exports = {
    forbidden: [
        forbid(
            'domain-imports-no-layer',
            'domain/ imports nothing from the other layers, types included.',
            { path: DOMAIN },
            { path: [USE_CASES, INFRASTRUCTURE, UI, API, MAIN] },
        ),
        forbid(
            'domain-is-plain',
            'domain/ is plain TypeScript: no framework.',
            { path: DOMAIN, pathNot: TEST_CODE },
            { path: FRAMEWORKS },
        ),
        forbid(
            'use-cases-import-domain-only',
            'use-cases/ imports domain/ only: it declares an interface for what it needs from infrastructure/.',
            { path: USE_CASES, pathNot: TEST_CODE },
            { path: [INFRASTRUCTURE, UI, API, MAIN] },
        ),
        forbid(
            'use-cases-apart',
            'A use case never calls another use case: what they share moves down to domain/. Types are fine.',
            { path: USE_CASES, pathNot: TEST_CODE },
            { path: USE_CASES, pathNot: TEST_CODE, dependencyTypesNot: ['type-only'] },
        ),
        forbid(
            'infrastructure-points-inward',
            'infrastructure/ never imports ui/, api/ or main.',
            { path: INFRASTRUCTURE },
            { path: [UI, API, MAIN] },
        ),
        forbid(
            'infrastructure-implements-only',
            'infrastructure/ imports from use-cases/ only the interfaces it implements.',
            { path: INFRASTRUCTURE },
            { path: USE_CASES, dependencyTypesNot: ['type-only'] },
        ),
        forbid(
            'io-in-infrastructure',
            'Only infrastructure/, api/ and main import I/O modules.',
            { path: SRC, pathNot: [INFRASTRUCTURE, API, MAIN, ...TEST_CODE] },
            { dependencyTypes: ['core'], path: IO_MODULES },
        ),
        forbid(
            'features-apart',
            'A feature in ui/ never imports another feature: shared pieces go in ui/common/.',
            { path: `${SRC}ui/([^/]+)/`, pathNot: `${SRC}ui/common/` },
            { path: UI, pathNot: [`${SRC}ui/$1/`, `${SRC}ui/common/`] },
        ),
        forbid(
            'common-ui-no-features',
            'ui/common/ never imports a feature.',
            { path: `${SRC}ui/common/` },
            { path: UI, pathNot: `${SRC}ui/common/` },
        ),
        forbid(
            'apps-apart',
            'Apps never import each other.',
            { path: '^apps/([^/]+)/' },
            { path: '^apps/', pathNot: '^apps/$1/' },
        ),
        forbid(
            'shared-no-node',
            'packages/shared runs in the UI: no Node modules.',
            { path: '^packages/shared/' },
            { dependencyTypes: ['core'] },
        ),
        forbid(
            'shared-no-apps',
            'packages/shared never imports an app.',
            { path: '^packages/shared/' },
            { path: '^apps/' },
        ),
        forbid('no-circular', 'Import cycles.', {}, { circular: true }),
        forbid(
            'no-orphans',
            'A module nothing imports. Add your entry points to pathNot.',
            {
                orphan: true,
                pathNot: [TEST_FILE, '(^|/)\\.[^/]+\\.(c?js|json)$', '\\.d\\.ts$', CONFIG, MAIN],
            },
            {},
        ),
        forbid('not-to-unresolvable', 'An import that resolves to nothing.', {}, { couldNotResolve: true }),
        forbid(
            'no-non-package-json',
            "A package missing from the importing app's package.json.",
            {},
            { dependencyTypes: ['npm-no-pkg', 'npm-unknown'] },
        ),
        forbid(
            'not-to-dev-dep',
            'Production code importing a dev dependency.',
            { path: '^(apps|packages|src)/', pathNot: [...TEST_CODE, CONFIG] },
            { dependencyTypes: ['npm-dev'], dependencyTypesNot: ['type-only'] },
        ),
        forbid(
            'not-to-test-file',
            'Production code importing a test file.',
            { pathNot: TEST_CODE },
            { path: TEST_FILE },
        ),
        forbid('not-to-mocks', 'Production code importing a mock.', { pathNot: TEST_CODE }, { path: '(^|/)mocks/' }),
    ],
    options: {
        doNotFollow: { path: 'node_modules' },
        exclude: { path: ['(^|/)(dist|coverage)/'] },
        tsPreCompilationDeps: true,
        // In a monorepo each app has its own `@/`, so `pnpm lint` runs once per app, each with its tsconfig.
        tsConfig: { fileName: 'tsconfig.json' },
        enhancedResolveOptions: {
            exportsFields: ['exports'],
            conditionNames: ['import', 'require', 'node', 'default', 'types'],
        },
    },
};
