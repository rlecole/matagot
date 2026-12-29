// Fails on source files longer than the character limit of the engineering standards.
// Checks the files given as arguments (lint-staged), else every file git tracks.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';

const SOURCE_LIMIT = 12_000;
const TEST_FILE_LIMIT = 16_000;
const CHECKED = /\.(js|cjs|mjs|jsx|ts|tsx|css|html)$/;
const TEST_FILE = /\.(test|spec)\.[jt]sx?$/;
const EXEMPT = /(^|\/)(dist|node_modules|docs)\//;

const trackedFiles = (): string[] =>
    execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);

const args = process.argv.slice(2).map((file) => relative(process.cwd(), file));
const files = (args.length > 0 ? args : trackedFiles()).filter((file) => CHECKED.test(file) && !EXEMPT.test(file));

let over = 0;
for (const file of files) {
    const limit = TEST_FILE.test(file) ? TEST_FILE_LIMIT : SOURCE_LIMIT;
    const { length } = readFileSync(file, 'utf8');
    if (length <= limit) {
        continue;
    }
    over += 1;
    console.error(`error  ${file}: ${length} characters, over the limit of ${limit}`);
}
if (over > 0) {
    console.error(`\n${over} file(s) over the character limit`);
    process.exitCode = 1;
}
