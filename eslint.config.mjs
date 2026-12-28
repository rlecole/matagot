import js from '@eslint/js';
import vitest from '@vitest/eslint-plugin';
import { defineConfig } from 'eslint/config';
import prettierConfig from 'eslint-config-prettier';
import importPlugin from 'eslint-plugin-import';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettierPlugin from 'eslint-plugin-prettier';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { fakes } from './eslint.config.fakes.mjs';
import { restricted, SKIPPED_TEST_MESSAGE, SKIPPING_PROPERTIES, TEST_FILES } from './eslint.config.restricted.mjs';
import { uiTests } from './eslint.config.uiTests.mjs';

const maxLines = (max) => ['error', { max, skipBlankLines: true, skipComments: true }];
const SKIPPED_TESTS = ['describe', 'it', 'test'].flatMap((object) =>
    SKIPPING_PROPERTIES.map((property) => ({ object, property, message: SKIPPED_TEST_MESSAGE })),
);

const upstreamNamingConvention = tseslint.plugin.rules['naming-convention'];
const FUNCTIONS = ['FunctionExpression', 'ArrowFunctionExpression'];
// A key that holds a function is a method, however it is written: it is not exempt.
const isDataProperty = ({ type, kind, value }) =>
    type === 'Property' && kind === 'init' && !FUNCTIONS.includes(value.type);
const isExemptQuotedKey = ({ type, parent }) =>
    type === 'Literal' && (isDataProperty(parent) || parent.type === 'TSPropertySignature');
// A quoted key of an object literal, an interface or a type literal is a name an outside API imposes. The naming
// rule runs as it is, minus its reports on those: it has no option that tells a quoted key from a bare one.
const namingConventionExceptQuotedKeys = {
    ...upstreamNamingConvention,
    create: (context) =>
        upstreamNamingConvention.create(
            Object.create(context, {
                report: { value: (problem) => isExemptQuotedKey(problem.node) || context.report(problem) },
            }),
        ),
};

export default defineConfig(
    {
        ignores: [
            '**/node_modules/',
            '**/dist/',
            '**/coverage/',
            '**/html-report/',
            '**/test-results/',
            '**/reports/',
            '**/.stryker-tmp/',
            // Each agent worktree is a full checkout with its own checks.
            '**/.claude/worktrees/',
        ],
    },
    {
        // No `eslint-disable` comment takes effect: a rule that is wrong for a file gets an override here, in review.
        linterOptions: { noInlineConfig: true },
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: { ...globals.browser, ...globals.node },
            parserOptions: { ecmaFeatures: { jsx: true } },
        },
        plugins: {
            import: importPlugin,
            prettier: prettierPlugin,
            standards: { rules: { 'naming-convention': namingConventionExceptQuotedKeys } },
        },
    },
    js.configs.recommended,
    prettierConfig,
    {
        rules: {
            eqeqeq: 'error',
            'array-callback-return': 'error',
            'new-cap': 'error',
            'no-undef': 'error',
            curly: 'error',
            'guard-for-in': 'error',
            'no-labels': 'error',
            'no-caller': 'error',
            'no-bitwise': 'error',
            'no-console': ['error', { allow: ['debug', 'info', 'time', 'timeEnd', 'trace'] }],
            'no-new-wrappers': 'error',
            'no-debugger': 'error',
            'no-eval': 'error',
            'no-redeclare': 'error',
            'no-fallthrough': 'error',
            'no-var': 'error',
            'prefer-template': 'error',
            radix: 'error',
            // A computed key with a constant name hides the name from the naming rule. Not caught: a key held in a
            // constant, a template literal, a cast, a concatenation, and a computed key in a type.
            'no-useless-computed-key': 'error',
            'prefer-destructuring': ['error', { array: false, object: true }, { enforceForRenamedProperties: false }],
            'import/order': [
                'error',
                {
                    'newlines-between': 'never',
                    pathGroups: [{ pattern: '@/**', group: 'external', position: 'after' }],
                },
            ],
            'import/no-duplicates': 'error',
            // Prettier owns the layout. It leaves a long string or comment alone, so the width is checked here too.
            'prettier/prettier': 'error',
            'max-len': ['error', { code: 120, ignoreUrls: true }],
            'no-unused-vars': ['error', { args: 'none', ignoreRestSiblings: true }],
            'max-lines': maxLines(250),
        },
    },
    {
        files: ['**/*.cjs'],
        languageOptions: { sourceType: 'commonjs' },
    },
    {
        files: ['**/src/api/**', '**/src/main.ts'],
        rules: { 'no-console': ['error', { allow: ['info', 'warn', 'error'] }] },
    },
    { files: ['scripts/**/*.ts'], rules: { 'no-console': 'off' } },
    {
        files: ['**/*.ts', '**/*.tsx'],
        extends: [tseslint.configs.recommended],
        // The type-aware rules below need the types: each file is read through its nearest tsconfig.
        languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
        rules: {
            // TypeScript checks undefined names itself, and the base rules misreport on types.
            'no-undef': 'off',
            'no-use-before-define': 'off',
            'no-unused-vars': 'off',
            '@typescript-eslint/no-unused-vars': ['error', { args: 'none', ignoreRestSiblings: true }],
            '@typescript-eslint/no-inferrable-types': 'error',
            '@typescript-eslint/no-unused-expressions': ['error', { allowTernary: true, allowShortCircuit: true }],
            'no-nested-ternary': 'error',
            '@typescript-eslint/no-floating-promises': 'error',
            '@typescript-eslint/switch-exhaustiveness-check': 'error',
            '@typescript-eslint/no-explicit-any': 'error',
            // An `any` from outside (`response.json()`, `JSON.parse`) gets a type only once it is parsed.
            '@typescript-eslint/no-unsafe-assignment': 'error',
            '@typescript-eslint/no-unsafe-return': 'error',
            '@typescript-eslint/no-unsafe-member-access': 'error',
            '@typescript-eslint/no-unsafe-call': 'error',
            '@typescript-eslint/no-unsafe-argument': 'error',
            '@typescript-eslint/no-unsafe-type-assertion': 'error',
            '@typescript-eslint/ban-ts-comment': [
                'error',
                { 'ts-expect-error': true, 'ts-ignore': true, 'ts-nocheck': true },
            ],
            'standards/naming-convention': [
                'warn',
                { selector: 'default', format: ['camelCase'] },
                { selector: 'import', format: ['camelCase', 'PascalCase'] },
                { selector: 'function', format: ['camelCase', 'PascalCase'] },
                { selector: 'property', format: ['camelCase', 'UPPER_CASE'] },
                { selector: 'variable', format: ['camelCase', 'PascalCase', 'UPPER_CASE'] },
                { selector: 'memberLike', format: ['camelCase', 'UPPER_CASE', 'PascalCase'] },
                { selector: 'parameter', format: ['camelCase'], leadingUnderscore: 'allow' },
                { selector: 'typeLike', format: ['PascalCase'] },
                {
                    selector: [
                        'objectLiteralProperty',
                        'typeProperty',
                        'classProperty',
                        'objectLiteralMethod',
                        'typeMethod',
                    ],
                    modifiers: ['requiresQuotes'],
                    format: null,
                },
            ],
        },
    },
    {
        files: TEST_FILES,
        plugins: { vitest },
        rules: {
            'max-lines': maxLines(400),
            'no-restricted-properties': ['error', ...SKIPPED_TESTS],
            'no-restricted-globals': [
                'error',
                ...['fdescribe', 'fit', 'xdescribe', 'xit', 'xtest'].map((name) => ({
                    name,
                    message: SKIPPED_TEST_MESSAGE,
                })),
            ],
            // A test that asserts nothing passes whatever the code does.
            'vitest/expect-expect': ['error', { assertFunctionNames: ['expect', 'expect*', 'assert*'] }],
            'vitest/valid-expect': 'error',
        },
    },
    {
        files: ['**/src/ui/**/*.{ts,tsx}'],
        extends: [react.configs.flat.recommended, react.configs.flat['jsx-runtime'], jsxA11y.flatConfigs.recommended],
        plugins: { 'react-hooks': reactHooks },
        settings: { react: { version: 'detect' } },
        rules: {
            'react/prop-types': 'off',
            'react/display-name': 'off',
            'react/self-closing-comp': ['error', { component: true, html: false }],
            'react-hooks/rules-of-hooks': 'error',
            'react-hooks/exhaustive-deps': 'error',
        },
    },
    // What each layer may not write. These entries come last: each replaces the lists of the ones above.
    ...restricted,
    ...uiTests,
    ...fakes,
);
