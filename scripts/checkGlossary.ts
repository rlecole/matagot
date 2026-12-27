// Fails when a name under src/ uses a word that GLOSSARY.md lists under "Avoid".
// The glossary lists such words in two forms, separated by commas: in the `Avoid` column of a table, or on
// a line that starts with `_Avoid_:`, after a list marker or not. A note in brackets is dropped. A glossary
// that lists them in any other form is read as listing none.
// Only the clear-cut names are checked:
// - the name of a file or a folder below src/, each part between its dots, the extension included;
// - an identifier the file itself chooses: a variable, a parameter, a function, a class and its members, a
//   type, a type parameter, an interface, an enum and its members, a namespace, and the name an import or an
//   export gives (`import a from`, `import * as a`, `import { b as a }`, `export { b as a }`,
//   `export * as a`).
// A name that may be someone else's is left alone: a named import with no new name, a default or namespace
// import that takes the name of its module (`userEvent` from `@testing-library/user-event`), a member access,
// a key of an object, a member of an interface or a type, and a variable that takes the name of the property
// it reads.
// Names are compared word by word, whatever their case: "play time" is found in `playTime`, `PLAY_TIME`
// and `play-time.ts`, and "bill" is not found in `billing`. So it cannot see a plural, a word glued to
// another without a capital, or a word in a string or a comment.
// Whether a name that passes is the right one stays with a reader.
// Checks the files under src/ or apps/<name>/src/, tracked or new. With no glossary, or no word in it,
// nothing fails.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import ts from 'typescript';

const GLOSSARY_PATH = 'GLOSSARY.md';
const AVOID_COLUMN = 'Avoid';
const AVOID_LINE = /^\s*(?:[-*+]\s+)?_Avoid_:(.*)$/;
const TABLE_ROW = /^\s*\|/;
const NOTES = /[([][^)\]]*[)\]]/g;
const CELL_BORDER = /(?<!\\)\|/;
const BELOW_SRC = /(?:^|\/)src\/(.+)$/;
const CODE_FILE = /\.(js|cjs|mjs|jsx|ts|tsx)$/;
const WORD_START = /(?<=[\p{Ll}\p{N}])(?=\p{Lu})/gu;
const NOT_A_WORD = /[^\p{L}\p{N}]+/u;
const DECLARATIONS = new Set([
    ts.SyntaxKind.VariableDeclaration,
    ts.SyntaxKind.FunctionDeclaration,
    ts.SyntaxKind.ClassDeclaration,
    ts.SyntaxKind.TypeAliasDeclaration,
    ts.SyntaxKind.InterfaceDeclaration,
    ts.SyntaxKind.EnumDeclaration,
    ts.SyntaxKind.Parameter,
    ts.SyntaxKind.TypeParameter,
    ts.SyntaxKind.EnumMember,
    ts.SyntaxKind.ModuleDeclaration,
    ts.SyntaxKind.FunctionExpression,
    ts.SyntaxKind.ClassExpression,
    ts.SyntaxKind.ImportClause,
    ts.SyntaxKind.NamespaceImport,
    ts.SyntaxKind.NamespaceExport,
]);
// A method or an accessor is a name of the file in a class only: in an object, it is a key.
const CLASS_MEMBERS = new Set([
    ts.SyntaxKind.PropertyDeclaration,
    ts.SyntaxKind.MethodDeclaration,
    ts.SyntaxKind.GetAccessor,
    ts.SyntaxKind.SetAccessor,
]);

const wordsOf = (name: string): string =>
    name.replace(WORD_START, ' ').toLowerCase().split(NOT_A_WORD).filter(Boolean).join(' ');

// The lists of the glossary, one per `_Avoid_:` line and one per cell of an `Avoid` column.
const avoidLists = (glossary: string): string[] => {
    const lists: string[] = [];
    let column = -1;
    let isInTable = false;
    for (const line of glossary.split(/\r?\n/)) {
        const cells = TABLE_ROW.test(line) ? line.split(CELL_BORDER).slice(1) : undefined;
        if (cells === undefined) {
            lists.push(AVOID_LINE.exec(line)?.[1] ?? '');
        } else if (!isInTable) {
            column = cells.findIndex((cell) => cell.trim() === AVOID_COLUMN);
        } else if (column >= 0) {
            lists.push(...cells.slice(column, column + 1));
        }
        isInTable = cells !== undefined;
    }
    return lists;
};

const avoidedWords = (): string[] =>
    avoidLists(readFileSync(GLOSSARY_PATH, 'utf8'))
        .flatMap((list) => list.replace(NOTES, '').split(','))
        .map(wordsOf)
        .filter(Boolean);

const projectFiles = (): string[] =>
    execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
        .split('\0')
        .filter((file) => BELOW_SRC.test(file) && existsSync(file));

const isDeclaration = (node: ts.Node): node is ts.NamedDeclaration =>
    DECLARATIONS.has(node.kind) || (CLASS_MEMBERS.has(node.kind) && ts.isClassLike(node.parent));

// The module of the app with such a name is reported by its file name.
const isNamedAfterItsModule = (name: ts.Node): boolean => {
    const clause = ts.isNamespaceImport(name.parent) ? name.parent.parent : name.parent;
    const specifier = ts.isImportClause(clause) ? clause.parent.moduleSpecifier : undefined;
    return (
        ts.isIdentifier(name) &&
        specifier !== undefined &&
        ts.isStringLiteral(specifier) &&
        ` ${wordsOf(specifier.text)} `.includes(` ${wordsOf(name.text)} `)
    );
};

const isChosenHere = (name: ts.Identifier | ts.PrivateIdentifier): boolean => {
    const { parent } = name;
    if (ts.isImportSpecifier(parent) || ts.isExportSpecifier(parent)) {
        return parent.propertyName !== undefined && parent.name === name;
    }
    if (ts.isBindingElement(parent)) {
        return parent.name === name && (parent.propertyName !== undefined || ts.isArrayBindingPattern(parent.parent));
    }
    return isDeclaration(parent) && parent.name === name && !isNamedAfterItsModule(name);
};

const chosenNames = (file: string): (ts.Identifier | ts.PrivateIdentifier)[] => {
    const names: (ts.Identifier | ts.PrivateIdentifier)[] = [];
    const collect = (node: ts.Node): void => {
        if ((ts.isIdentifier(node) || ts.isPrivateIdentifier(node)) && isChosenHere(node)) {
            names.push(node);
        }
        ts.forEachChild(node, collect);
    };
    collect(ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true));
    return names;
};

const problemsOf = (file: string, avoided: string[]): string[] => {
    const avoidedIn = (name: string): string | undefined => {
        const words = ` ${wordsOf(name)} `;
        return avoided.find((word) => words.includes(` ${word} `));
    };
    const problems = (BELOW_SRC.exec(file)?.[1] ?? '')
        .split(/[/.]/)
        .map(avoidedIn)
        .filter((word) => word !== undefined)
        .map((word) => `"${word}" is a word the glossary says to avoid`);
    for (const name of CODE_FILE.test(file) ? chosenNames(file) : []) {
        const word = avoidedIn(name.text);
        if (word !== undefined) {
            const line = name.getSourceFile().getLineAndCharacterOfPosition(name.getStart()).line + 1;
            problems.push(`line ${line}: "${name.text}" holds "${word}", a word the glossary says to avoid`);
        }
    }
    return problems;
};

const listed = existsSync(GLOSSARY_PATH) ? avoidedWords() : [];
let problemCount = 0;
for (const file of listed.length > 0 ? projectFiles() : []) {
    for (const problem of problemsOf(file, listed)) {
        problemCount += 1;
        console.error(`error  ${file}: ${problem}`);
    }
}
if (problemCount > 0) {
    console.error(`\n${problemCount} name(s) with a word to avoid`);
    process.exitCode = 1;
}
