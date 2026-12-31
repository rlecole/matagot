// Runs around every UI test: the `component` project of vitest.config.ts loads it.
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect, vi, type MockInstance } from 'vitest';

const LOGGED = 'A UI test never logs console.error or console.warn: fix what the message reports';
const REPORTED = 'A UI test calls reportError only when it expects to: stub it in the test, and assert the error';
let consoleSpies: MockInstance[] = [];
let reportError = vi.fn();

beforeEach(() => {
    consoleSpies = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];
    // happy-dom has no reportError. A test that expects a report puts its own stub in place of this one.
    reportError = vi.fn();
    vi.stubGlobal('reportError', reportError);
});

afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.unstubAllGlobals();
    for (const spy of consoleSpies) {
        expect(spy, LOGGED).not.toHaveBeenCalled();
    }
    expect(reportError, REPORTED).not.toHaveBeenCalled();
});
