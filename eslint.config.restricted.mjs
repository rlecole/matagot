// What each layer may not write: the `no-restricted-*` rules, kept out of eslint.config.mjs for its length.
// An entry that sets `no-restricted-syntax` replaces the whole list for its files, and the last entry that
// names a file wins. That is why each list is built from the constants below.
export const SPECS = ['**/*.{test,spec}.{ts,tsx}'];
const TEST_CODE = [...SPECS, '**/mocks/**'];
export const SKIPPED_TEST_MESSAGE =
    'A skipped or focused test hides a failure. Fix the test, or delete it and say why.';
// `.fails` passes while the code is wrong; `.skipIf` and `.runIf` skip on a condition nobody reads.
export const SKIPPING_PROPERTIES = ['only', 'skip', 'todo', 'skipIf', 'runIf', 'fails'];

const refuse = (message, ...selectors) => selectors.map((selector) => ({ selector, message }));

const DOUBLE_CAST = refuse(
    'No double cast (`as unknown as T`): it switches the type check off. Build a value of the right type.',
    "TSAsExpression[expression.type='TSAsExpression']",
);
const LOCAL_STORAGE = refuse(
    'Local storage is read and written in infrastructure/.',
    "Identifier[name='localStorage']",
);
const CLOCK = refuse(
    'domain/ and use-cases/ never read the clock: they take `now` as a parameter.',
    "NewExpression[callee.name='Date'][arguments.length=0]",
    "CallExpression[callee.object.name=/^(Date|performance)$/][callee.property.name='now']",
);
const RANDOM = refuse(
    'domain/ draws no random value: it takes the value, or the new id, as a parameter.',
    'MemberExpression[property.name=/^(random|randomUUID|getRandomValues)$/]',
    'ImportDeclaration[source.value=/^(node:)?crypto$/] ImportSpecifier[imported.name=/^random/]',
);
const BARE_ERROR = refuse(
    'An expected failure is a DomainError with its kind, not a bare Error.',
    ":matches(NewExpression, CallExpression)[callee.name='Error']",
);
const ENVIRONMENT = refuse(
    'The environment is read once, in main.ts, and passed down as parsed values.',
    "MemberExpression[object.name='process'][property.name='env']",
    "VariableDeclarator[init.name='process'] > ObjectPattern > Property[key.name='env']",
);
const HOOK_OUTSIDE_ITS_FILE = refuse(
    'A hook lives in its own useXxx/useXxx.ts file.',
    'ExportNamedDeclaration > FunctionDeclaration[id.name=/^use[A-Z]/]',
    'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[id.name=/^use[A-Z]/]',
);
const TEST_DODGES = [
    // `it.concurrent.skip`: the property rule of the spec entry only sees `it.skip`.
    ...refuse(
        SKIPPED_TEST_MESSAGE,
        `MemberExpression[property.name=/^(${SKIPPING_PROPERTIES.join('|')})$/]` +
            "[object.type='MemberExpression']:has(Identifier[name=/^(describe|it|test)$/])",
    ),
    ...refuse(
        'A mock stands only at the outside boundary. For a module of the app, pass an in-memory fake.',
        "CallExpression[callee.object.name='vi'][callee.property.name=/^(mock|doMock)$/]" +
            ':matches([arguments.0.value=/^([.]|@\\u002F)/], [arguments.0.source.value=/^([.]|@\\u002F)/])',
    ),
    ...refuse(
        'An assertion on a constant passes whatever the code does. Assert on what the code returns.',
        "CallExpression[callee.name='expect'][arguments.0.type='Literal']",
    ),
];

const NETWORK_MESSAGE = 'Network calls belong in infrastructure/.';
const NETWORK_GLOBALS = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'];
// Add the HTTP client the project uses.
const HTTP_CLIENTS = [
    'axios',
    'ky',
    'got',
    'undici',
    'node-fetch',
    'cross-fetch',
    'isomorphic-fetch',
    'superagent',
    'ofetch',
    'wretch',
    'graphql-request',
];
const network = {
    files: ['**/src/**'],
    ignores: ['**/src/infrastructure/**', ...TEST_CODE],
    rules: {
        'no-restricted-globals': ['error', ...NETWORK_GLOBALS.map((name) => ({ name, message: NETWORK_MESSAGE }))],
        'no-restricted-properties': [
            'error',
            { object: 'navigator', property: 'sendBeacon', message: NETWORK_MESSAGE },
            ...['globalThis', 'window', 'self'].flatMap((object) =>
                NETWORK_GLOBALS.map((property) => ({ object, property, message: NETWORK_MESSAGE })),
            ),
        ],
        'no-restricted-imports': [
            'error',
            { patterns: [{ regex: `^(${HTTP_CLIENTS.join('|')})(/|$)`, message: NETWORK_MESSAGE }] },
        ],
    },
};

const restrict = (files, ...lists) => ({
    files,
    rules: { 'no-restricted-syntax': ['error', ...DOUBLE_CAST, ...lists.flat()] },
});

export const restricted = [
    network,
    restrict(['**/src/**/*.{ts,tsx}'], LOCAL_STORAGE, ENVIRONMENT),
    restrict(['**/src/main.{ts,tsx}'], LOCAL_STORAGE),
    restrict(['**/src/domain/**/*.ts'], CLOCK, RANDOM, BARE_ERROR, LOCAL_STORAGE, ENVIRONMENT),
    restrict(['**/src/use-cases/**/*.ts'], CLOCK, BARE_ERROR, LOCAL_STORAGE, ENVIRONMENT),
    restrict(['**/src/ui/**/*.{ts,tsx}'], LOCAL_STORAGE, ENVIRONMENT, HOOK_OUTSIDE_ITS_FILE),
    restrict(['**/src/ui/**/use*/use*.ts'], LOCAL_STORAGE, ENVIRONMENT),
    restrict(['**/src/infrastructure/**'], ENVIRONMENT),
    restrict(['**/setupTests*.ts', '**/mocks/**']),
    restrict(SPECS, TEST_DODGES),
];
