// Mutation tests: each rule of domain/ and use-cases/ is changed in turn, and a unit test must fail.
// Coverage says a line ran; this says a test would notice if the line were wrong.
export default {
    testRunner: 'vitest',
    plugins: ['@stryker-mutator/vitest-runner'],
    vitest: { configFile: 'vitest.config.mutation.ts' },
    mutate: ['src/domain/**/*.ts', 'src/use-cases/**/*.ts', '!src/**/*.spec.ts', '!src/**/mocks/**'],
    // The wording of a message is not a behaviour, so a changed string is not counted.
    mutator: { excludedMutations: ['StringLiteral'] },
    coverageAnalysis: 'perTest',
    reporters: ['clear-text', 'progress'],
    // Below `break` the run fails.
    thresholds: { high: 90, low: 80, break: 80 },
};
