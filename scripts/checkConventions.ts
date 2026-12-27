// Fails on the conventions of the engineering standards that no lint rule covers:
// a file or folder named service, manager or utils, an index file that only re-exports,
// a script of package.json that allows a test run with no test, a to-do comment with no ticket key,
// a comment that cites a ticket or tells history, and a comment that hides code from the coverage or
// the mutation tests.
// Checks the files given as arguments (lint-staged), else every file git tracks.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';

const CHECKED = /\.(js|cjs|mjs|jsx|ts|tsx)$/;
const EXEMPT = /(^|\/)(dist|node_modules|docs)\//;
const VAGUE_NAME = /^(utils?|services?|managers?)$|(Service|Manager|Utils?)$/;
const TODO = /(\/\/|\/\*|^\s*\*).*\b(TODO|FIXME)\b/;
// The shape of one ticket key of the project. Of its flags only i is kept: with g or y the check would skip lines.
// A loose shape accepts more: with \d+, any number in brackets is a key.
const TICKET_KEY = /#\d+/;
// With an anchor or its own brackets, the shape matches no key in brackets and every to-do comment is refused.
const NOT_A_KEY_ALONE = /^\^|^\\\(|(^|[^\\])\$$|\\\)$/;
const KEY_FLAGS = TICKET_KEY.ignoreCase ? 'i' : '';
const KEY_IN_BRACKETS = new RegExp(`\\((${TICKET_KEY.source})\\)`, KEY_FLAGS);
// Neither tool has an option that ignores these comments, so they are refused here. They may span lines.
const PROOF_SWITCH = /\bStryker\s+(disable|restore)\b|\b(v8|c8|istanbul|node:coverage)\s+ignore\b/;
const COMMENTS = /\/\*[\s\S]*?\*\/|\/\/.*$/gm;
// A string is matched too, so that its text is never read as a comment.
const COMMENT_OR_STRING = /\/\*[\s\S]*?\*\/|\/\/.*$|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\[\s\S]|[^`\\])*`/gm;
const TO_DO = /\b(TODO|FIXME)\b/;
const KEY_AS_A_WORD = new RegExp(`(?<![\\w-])(${TICKET_KEY.source})(?![\\w-])`, KEY_FLAGS);
const HISTORY = /\b(as before|for now|the old)\b/i;
const PACKAGE_FILE = /(^|\/)package\.json$/;
// The flag of Vitest and of Jest, in either spelling.
const EMPTY_RUN = /passWithNoTests|pass-with-no-tests/;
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

// The lines of every comment of the source, each with its line number.
const commentLines = (source: string): { text: string; line: number }[] =>
    [...source.matchAll(COMMENT_OR_STRING)]
        .filter((match) => match[0].startsWith('/'))
        .flatMap((match) => {
            const first = source.slice(0, match.index).split('\n').length;
            return match[0].split('\n').map((text, offset) => ({ text, line: first + offset }));
        });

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
        if (TODO.test(line) && !KEY_IN_BRACKETS.test(line)) {
            problems.push(
                `line ${index + 1}: a TODO carries a ticket key in brackets, as in "TODO: … (key)": ` +
                    `the key matches /${TICKET_KEY.source}/${KEY_FLAGS}`,
            );
        }
    });
    for (const { text, line } of commentLines(source)) {
        if (!TO_DO.test(text) && KEY_AS_A_WORD.test(text)) {
            problems.push(`line ${line}: a comment cites no ticket: only a TODO names one, as in "TODO: … (key)"`);
        }
        const history = HISTORY.exec(text);
        if (history !== null) {
            problems.push(`line ${line}: a comment tells no history ("${history[0]}"): describe the current code`);
        }
    }
    return problems;
};

const scriptProblemsOf = (file: string): string[] => {
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
    const scripts: unknown =
        typeof parsed === 'object' && parsed !== null && 'scripts' in parsed ? parsed.scripts : undefined;
    if (typeof scripts !== 'object' || scripts === null) {
        return [];
    }
    return Object.entries(scripts)
        .filter(([, command]) => typeof command === 'string' && EMPTY_RUN.test(command))
        .map(([name]) => `the script "${name}" allows a test run with no test: add the first test`);
};

if (NOT_A_KEY_ALONE.test(TICKET_KEY.source)) {
    console.error(`error  TICKET_KEY is the shape of a key alone: write ${TICKET_KEY} with no ^ or $ and no brackets`);
    process.exit(1);
}

const args = process.argv.slice(2).map((file) => relative(process.cwd(), file));
const named = (args.length > 0 ? args : trackedFiles()).filter((file) => !EXEMPT.test(file));
const files = named.filter((file) => CHECKED.test(file));
const packageFiles = named.filter((file) => PACKAGE_FILE.test(file));

let found = 0;
for (const file of files) {
    for (const problem of problemsOf(file)) {
        found += 1;
        console.error(`error  ${file}: ${problem}`);
    }
}
for (const file of packageFiles) {
    for (const problem of scriptProblemsOf(file)) {
        found += 1;
        console.error(`error  ${file}: ${problem}`);
    }
}
if (found > 0) {
    console.error(`\n${found} convention problem(s)`);
    process.exitCode = 1;
}
