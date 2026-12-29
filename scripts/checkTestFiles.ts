// Fails when a module has no test file at the level the architecture rules give it:
// - an interface file of use-cases/ that something implements has a .contract.spec.ts beside it;
// - every implementation of an interface, the in-memory fake included, is imported as a value by the
//   contract test file of that interface: an integration test file beside it does not replace the suite;
// - another module of infrastructure/ that imports use-cases/, or that code outside the layer imports,
//   has an .integration.spec.ts beside it, or a contract test file imports it;
// - a route file of api/ (named xxxRoutes.ts, or in a routes/ folder) has a .functional.spec.ts beside it;
// - a hook of ui/ (useXxx/useXxx.ts) has a test file beside it.
// domain/ and use-cases/ are left to the coverage and mutation thresholds. A component needs no test file.
// The compiler says what implements what, for the files of each tsconfig.json. An interface is an exported
// type of use-cases/ with at least one method. An implementation is a module of infrastructure/ or a file
// of a mocks/ folder with an export that fits the interface: an object, a class, or what a function
// returns, a promise unwrapped. So anything that fits counts: a helper that returns the interface, an
// implementation of a wider interface, a type of use-cases/ that holds a function.
// The rest reads file names and import lines, never what a test file asserts. So the check cannot see an
// empty test file, a contract suite that imports an implementation and never runs it, an implementation of a generic
// interface, an implementation that is not exported, an interface nothing implements yet, a route file
// under another name, a dynamic import(), or an alias other than `@/` for src/.
// An interface without its contract test file is reported once: its implementations are not.
// Checks every file of the project, tracked or new: a test file counts for the file beside it.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path/posix';
import ts from 'typescript';

const SOURCE = /\.tsx?$/;
const NOT_CODE = /\.d\.ts$|\.(test|spec)\.tsx?$|(^|\/)(dist|node_modules)\//;
const MOCKS = /(^|\/)mocks\//;
const LAYER = /^(.*\/)?src\/(use-cases|infrastructure|api|ui)\//;
const CONTRACT_TEST_FILE = /\.contract\.spec\.tsx?$/;
const ROUTE = /(^|\/)routes\/|routes?\.tsx?$/i;
const HOOK = /\/(use[A-Z][^/]*)\/\1\.tsx?$/;
const IMPORT = /\b(?:import|export)\s+(type\s+)?(?:([^'";]*?)\sfrom\s*)?['"]([^'"]+)['"]/g;
const TYPE_NAME = /\btype\s+\w+(\s+as\s+\w+)?/g;

interface Import {
    target: string;
    isTypeOnly: boolean;
    bindsAValue: boolean;
}

const projectFiles = (): string[] =>
    execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
        .split('\n')
        .filter((file) => SOURCE.test(file) && existsSync(file));

const stemOf = (file: string): string => file.replace(/\.(ts|tsx|js|jsx)$/, '');
const srcOf = (file: string): string => file.slice(0, file.lastIndexOf('src/') + 'src/'.length);
const layerOf = (file: string): string | undefined => LAYER.exec(file)?.[2];

// The import and export statements of a file, as the parser sees them: one written in a comment is none.
const importStatementsOf = (file: string): string => {
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
    return source.statements
        .filter((statement) => ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement))
        .map((statement) => statement.getText(source))
        .join('\n');
};

// The files a file imports, without their extension. A package resolves to nothing.
const importsOf = (file: string): Import[] =>
    [...importStatementsOf(file).matchAll(IMPORT)].flatMap(([, type, clause, specifier]) => {
        const isTypeOnly = type !== undefined;
        // `import { type A }` and a side-effect import bind no value: nothing can run against them.
        const bindsAValue = !isTypeOnly && /\w/.test((clause ?? '').replace(TYPE_NAME, ''));
        const imported = { isTypeOnly, bindsAValue };
        if (specifier.startsWith('@/')) {
            return [{ target: stemOf(join(srcOf(file), specifier.slice(2))), ...imported }];
        }
        return specifier.startsWith('.') ? [{ target: stemOf(join(dirname(file), specifier)), ...imported }] : [];
    });

const files = projectFiles();
const sources = files.filter((file) => !NOT_CODE.test(file) && !MOCKS.test(file));
const mocks = files.filter((file) => !NOT_CODE.test(file) && MOCKS.test(file));
const existing = new Set(files);
const testFilesOf = (file: string, level: string): string[] =>
    ['ts', 'tsx']
        .map((extension) => `${stemOf(file)}${level}.spec.${extension}`)
        .filter((testFile) => existing.has(testFile));
const hasTestFile = (file: string, level: string): boolean => testFilesOf(file, level).length > 0;

const imports = new Map(sources.map((file) => [file, importsOf(file)]));
const targetsOf = (from: string[], isCounted: (imported: Import) => boolean = () => true): Set<string> =>
    new Set(
        from.flatMap((file) => (imports.get(file) ?? importsOf(file)).filter(isCounted).map(({ target }) => target)),
    );

const underContract = targetsOf(files.filter((file) => CONTRACT_TEST_FILE.test(file)));
const infrastructure = sources.filter((file) => layerOf(file) === 'infrastructure');
const usedOutsideItsLayer = targetsOf(
    sources.filter((file) => layerOf(file) !== 'infrastructure'),
    ({ isTypeOnly }) => !isTypeOnly,
);
const importsUseCases = (file: string): boolean =>
    (imports.get(file) ?? []).some(({ target }) => layerOf(target) === 'use-cases');

// A config the compiler cannot use says nothing of what implements what: the check fails and says why.
const unreadable: string[] = [];
const followed = new Set<string>();
// A tsconfig.json and the configs it references: a solution-style one lists no file of its own.
const configsFrom = (tsconfig: string): ts.ParsedCommandLine[] => {
    if (followed.has(tsconfig)) {
        return [];
    }
    followed.add(tsconfig);
    const host = { ...ts.sys, onUnRecoverableConfigFileDiagnostic: (): void => undefined };
    const parsed = ts.getParsedCommandLineOfConfigFile(tsconfig, undefined, host);
    const error = ts.readConfigFile(tsconfig, ts.sys.readFile).error ?? parsed?.errors[0];
    if (parsed === undefined || error !== undefined) {
        const reason = error ? ts.flattenDiagnosticMessageText(error.messageText, ' ') : 'no such file';
        unreadable.push(`${relative(process.cwd(), tsconfig)}: cannot be read: ${reason}`);
        return [];
    }
    const references = (parsed.projectReferences ?? []).map((reference) => ts.resolveProjectReferencePath(reference));
    return [parsed, ...references.flatMap(configsFrom)];
};

// Each implementation among the files of one config, with the file of an interface it fits.
const implementationsIn = ({ fileNames, options }: ts.ParsedCommandLine): [string, string][] => {
    const program = ts.createProgram(fileNames, options);
    const checker = program.getTypeChecker();
    const exportsOf = (file: string): ts.Symbol[] => {
        const source = program.getSourceFile(join(process.cwd(), file));
        const module = source && checker.getSymbolAtLocation(source);
        return module ? checker.getExportsOfModule(module) : [];
    };
    const hasMethod = (type: ts.Type): boolean =>
        type.getProperties().some((member) => checker.getTypeOfSymbol(member).getCallSignatures().length > 0);
    const interfaces = sources
        .filter((file) => layerOf(file) === 'use-cases')
        .flatMap((file) =>
            exportsOf(file)
                .filter(({ declarations = [] }) =>
                    declarations.some((one) => ts.isInterfaceDeclaration(one) || ts.isTypeAliasDeclaration(one)),
                )
                .map((symbol) => ({ file, type: checker.getDeclaredTypeOfSymbol(symbol) }))
                .filter(({ type }) => hasMethod(type)),
        );
    // `any` and `never` fit every interface: an export the compiler cannot type is not an implementation.
    const builtBy = (symbol: ts.Symbol): ts.Type[] => {
        const type = checker.getTypeOfSymbol(symbol);
        const signatures = [...type.getCallSignatures(), ...type.getConstructSignatures()];
        return [type, ...signatures.map((signature) => signature.getReturnType())]
            .map((built) => checker.getAwaitedType(built) ?? built)
            .filter((built) => !['any', 'never'].includes(checker.typeToString(built)));
    };
    return [...infrastructure, ...mocks].flatMap((file) => {
        const built = exportsOf(file).flatMap(builtBy);
        return interfaces
            .filter(({ type }) => built.some((one) => checker.isTypeAssignableTo(one, type)))
            .map((implemented): [string, string] => [file, implemented.file]);
    });
};

const configs = ts.sys.readDirectory(process.cwd(), ['.json'], undefined, ['**/tsconfig.json']).flatMap(configsFrom);
if (sources.length > 0 && !configs.some(({ fileNames }) => fileNames.length > 0)) {
    unreadable.push('no tsconfig.json gives the compiler a file: it cannot say what implements an interface');
}
const implementations = configs.flatMap(implementationsIn);
const implemented = new Set(implementations.map(([, interfaceFile]) => interfaceFile));
const runsAgainst = (suite: string, file: string): boolean =>
    targetsOf([suite], ({ bindsAValue }) => bindsAValue).has(stemOf(file));
const contractSuiteWithout = (file: string): string | undefined =>
    implementations
        .filter(([implementation]) => implementation === file)
        .flatMap(([, interfaceFile]) => testFilesOf(interfaceFile, '.contract'))
        .find((suite) => !runsAgainst(suite, file));

const missingTestFileOf = (file: string): string | undefined => {
    const stem = stemOf(file);
    const layer = layerOf(file);
    if (layer === 'use-cases' && implemented.has(file) && !hasTestFile(file, '.contract')) {
        return 'an interface has a contract test file, run against the fake and every implementation';
    }
    if (
        layer === 'infrastructure' &&
        !implementations.some(([implementation]) => implementation === file) &&
        (importsUseCases(file) || usedOutsideItsLayer.has(stem)) &&
        !hasTestFile(file, '.integration') &&
        !underContract.has(stem)
    ) {
        return 'a module of infrastructure/ has an integration test file, or a contract test file that runs against it';
    }
    if (layer === 'api' && ROUTE.test(file) && !hasTestFile(file, '.functional')) {
        return 'a route file has a functional test file';
    }
    if (layer === 'ui' && HOOK.test(file) && !hasTestFile(file, '')) {
        return 'a hook has a test file';
    }
    return undefined;
};

const problemOf = (file: string): string | undefined => {
    const suite = contractSuiteWithout(file);
    if (suite !== undefined) {
        return `outside its contract suite: ${suite} imports every implementation of its interface, the fake included`;
    }
    const missing = MOCKS.test(file) ? undefined : missingTestFileOf(file);
    return missing === undefined ? undefined : `no test file at its level: ${missing}`;
};

let found = 0;
for (const problem of unreadable) {
    process.exitCode = 1;
    console.error(`error  ${problem}`);
}
for (const file of [...sources, ...mocks]) {
    const problem = problemOf(file);
    if (problem !== undefined) {
        found += 1;
        console.error(`error  ${file}: ${problem}`);
    }
}
if (found > 0) {
    console.error(`\n${found} module(s) without a test file at their level, or outside their contract suite`);
    process.exitCode = 1;
}
