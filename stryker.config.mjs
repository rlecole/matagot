// Mutation tests: each rule of domain/ and use-cases/ and each hook of ui/ is changed in turn, and a unit or
// component test must fail. infrastructure/ is left out: its tests need an engine, too slow to run per mutant.
// Coverage says a line ran; this says a test would notice if the line were wrong.
export default {
    testRunner: 'vitest',
    plugins: ['@stryker-mutator/vitest-runner'],
    // The workers are forks, as in the Vitest config: Stryker then keeps the flag that config gives them.
    vitest: { configFile: 'vitest.config.mutation.ts', pool: 'forks' },
    mutate: [
        'src/domain/**/*.ts',
        'src/use-cases/**/*.ts',
        'src/ui/**/use[A-Z]*.{ts,tsx}',
        '!src/**/*.spec.{ts,tsx}',
        '!src/**/mocks/**',
    ],
    // The wording of a message is not a behaviour, so a changed string is not counted.
    mutator: { excludedMutations: ['StringLiteral'] },
    coverageAnalysis: 'perTest',
    reporters: ['clear-text', 'progress'],
    thresholds: { high: 90, low: 80, break: 80 },
};
