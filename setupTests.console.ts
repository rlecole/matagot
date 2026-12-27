// Runs around every UI test: the `component` project of vitest.config.ts loads it.
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect, vi, type MockInstance } from 'vitest';

const LOGGED = 'A UI test never logs console.error or console.warn: fix what the message reports';
let consoleSpies: MockInstance[] = [];

beforeEach(() => {
    consoleSpies = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];
});

afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.unstubAllGlobals();
    for (const spy of consoleSpies) {
        expect(spy, LOGGED).not.toHaveBeenCalled();
    }
});
