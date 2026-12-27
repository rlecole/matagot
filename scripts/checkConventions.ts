// Fails on the conventions of the engineering standards that no lint rule covers:
// a file or folder named service, manager or utils, an index file that only re-exports,
// a to-do comment with no ticket key, and a comment that hides code from the coverage or the mutation tests.
// Checks the files given as arguments (lint-staged), else every file git tracks.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';

const CHECKED = /\.(js|cjs|mjs|jsx|ts|tsx)$/;
const EXEMPT = /(^|\/)(dist|node_modules|docs)\//;
const VAGUE_NAME = /^(utils?|services?|managers?)$|(Service|Manager|Utils?)$/;
const TODO = /(\/\/|\/\*|^\s*\*).*\b(TODO|FIXME)\b/;
const TICKET_KEY = /\([A-Z][A-Z0-9]*-\d+\)|\(#\d+\)/;
// Neither tool has an option that ignores these comments, so they are refused here. They may span lines.
const PROOF_SWITCH = /\bStryker\s+(disable|restore)\b|\b(v8|c8|istanbul|node:coverage)\s+ignore\b/;
const COMMENTS = /\/\*[\s\S]*?\*\/|\/\/.*$/gm;
const RE_EXPORT = /^export\b[\s\S]*\bfrom\s*['"][^'"]+['"]$/;

const trackedFiles = (): string[] =>
    execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);

const vagueSegment = (file: string): string | undefined =>
    file
        .split('/')
        .map((segment) => segment.replace(/\..*$/, ''))
        .find((name) => VAGUE_NAME.test(name));

const onlyReExports = (source: string): boolean => {
    const statements = source
        .replace(COMMENTS, '')
        .split(';')
        .map((statement) => statement.trim())
        .filter(Boolean);
    return statements.length > 0 && statements.every((statement) => RE_EXPORT.test(statement));
};

const problemsOf = (file: string): string[] => {
    const problems: string[] = [];
    const vague = vagueSegment(file);
    if (vague !== undefined) {
        problems.push(
            `"${vague}" says nothing about the code: name it as a rule, use case, repository, client or adapter`,
        );
    }
    const source = readFileSync(file, 'utf8');
    if (/(^|\/)index\.[jt]sx?$/.test(file) && onlyReExports(source)) {
        problems.push('an index file never only re-exports: import each module from its own file');
    }
    if (PROOF_SWITCH.test(source)) {
        problems.push('no comment switches off the coverage or the mutation tests: test the code instead');
    }
    source.split('\n').forEach((line, index) => {
        if (TODO.test(line) && !TICKET_KEY.test(line)) {
            problems.push(`line ${index + 1}: a TODO carries a ticket key, as in "TODO: … (ABC-123)"`);
        }
    });
    return problems;
};

const args = process.argv.slice(2).map((file) => relative(process.cwd(), file));
const files = (args.length > 0 ? args : trackedFiles()).filter((file) => CHECKED.test(file) && !EXEMPT.test(file));

let found = 0;
for (const file of files) {
    for (const problem of problemsOf(file)) {
        found += 1;
        console.error(`error  ${file}: ${problem}`);
    }
}
if (found > 0) {
    console.error(`\n${found} convention problem(s)`);
    process.exitCode = 1;
}
