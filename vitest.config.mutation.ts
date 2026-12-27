import { defineConfig } from 'vitest/config';
import base from './vitest.config';

// The mutation tests run the unit tests only: a slower level needs an engine, and a live test a real service.
const projects = (base.test?.projects ?? []).filter(
    (project) => typeof project === 'object' && 'test' in project && project.test?.name === 'unit',
);

export default defineConfig({ ...base, test: { ...base.test, projects } });
