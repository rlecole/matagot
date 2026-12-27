import { defineConfig } from 'vitest/config';
import base from './vitest.config';

// The mutation tests run the unit and component tests only: a slower level needs an engine, and a live test a
// real service.
const FAST: unknown[] = ['unit', 'component'];
const projects = (base.test?.projects ?? []).filter(
    (project) => typeof project === 'object' && 'test' in project && FAST.includes(project.test?.name),
);

export default defineConfig({ ...base, test: { ...base.test, projects } });
