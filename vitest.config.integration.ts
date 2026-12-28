import { defineConfig } from 'vitest/config';
import base, { TEST_FIRST } from './vitest.config';

// infrastructure/ needs its engine, so the slower levels are the ones that run it: their run checks its coverage.
const coverage = {
    ...base.test?.coverage,
    include: ['src/infrastructure/**/*.{ts,tsx}'],
    thresholds: { 'src/infrastructure/**': TEST_FIRST },
};

export default defineConfig({ ...base, test: { ...base.test, coverage } });
