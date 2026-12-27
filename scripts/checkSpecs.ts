// Fails when a module has no spec at the level the architecture rules give it:
// - an interface file of use-cases/ (a file that infrastructure/ imports) has a .contract.spec.ts beside it;
// - a module of infrastructure/ that implements an interface, or that code outside the layer imports,
//   has an .integration.spec.ts beside it, or a contract spec imports it;
// - a route file of api/ (named xxxRoutes.ts, or in a routes/ folder) has a .functional.spec.ts beside it;
// - a hook of ui/ (useXxx/useXxx.ts) has a spec beside it.
// domain/ and use-cases/ are left to the coverage and mutation thresholds. A component needs no spec.
// It reads file names and import lines, never what a spec asserts. So it cannot see an empty spec, an
// interface nothing implements yet, a route file under another name, a dynamic import(), or an alias other
// than `@/` for src/.
// Checks every file of the project, tracked or new: a spec counts for the file beside it.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path/posix';

const SOURCE = /\.tsx?$/;
const NOT_SOURCE = /\.d\.ts$|\.(test|spec)\.tsx?$|(^|\/)(mocks|dist|node_modules)\//;
const LAYER = /^(.*\/)?src\/(use-cases|infrastructure|api|ui)\//;
const CONTRACT_SPEC = /\.contract\.spec\.tsx?$/;
const ROUTE = /(^|\/)routes\/|routes?\.tsx?$/i;
const HOOK = /\/(use[A-Z][^/]*)\/\1\.tsx?$/;
const IMPORT = /\b(?:import|export)\s+(type\s+)?(?:[^'";]*?\sfrom\s*)?['"]([^'"]+)['"]/g;

interface Import {
    target: string;
    isTypeOnly: boolean;
}

const projectFiles = (): string[] =>
    execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
        .split('\n')
        .filter((file) => SOURCE.test(file) && existsSync(file));

const stemOf = (file: string): string => file.replace(/\.(ts|tsx|js|jsx)$/, '');
const srcOf = (file: string): string => file.slice(0, file.lastIndexOf('src/') + 'src/'.length);
const layerOf = (file: string): string | undefined => LAYER.exec(file)?.[2];

// The files a file imports, without their extension. A package resolves to nothing.
const importsOf = (file: string): Import[] =>
    [...readFileSync(file, 'utf8').matchAll(IMPORT)].flatMap(([, type, specifier]) => {
        const isTypeOnly = type !== undefined;
        if (specifier.startsWith('@/')) {
            return [{ target: stemOf(join(srcOf(file), specifier.slice(2))), isTypeOnly }];
        }
        return specifier.startsWith('.') ? [{ target: stemOf(join(dirname(file), specifier)), isTypeOnly }] : [];
    });

const files = projectFiles();
const sources = files.filter((file) => !NOT_SOURCE.test(file));
const existing = new Set(files);
const hasSpec = (file: string, level: string): boolean =>
    ['ts', 'tsx'].some((extension) => existing.has(`${stemOf(file)}${level}.spec.${extension}`));

const imports = new Map(sources.map((file) => [file, importsOf(file)]));
const targetsOf = (from: string[], isCounted: (imported: Import) => boolean = () => true): Set<string> =>
    new Set(
        from.flatMap((file) => (imports.get(file) ?? importsOf(file)).filter(isCounted).map(({ target }) => target)),
    );

const underContract = targetsOf(files.filter((file) => CONTRACT_SPEC.test(file)));
const infrastructure = sources.filter((file) => layerOf(file) === 'infrastructure');
// By the dependency rules, what infrastructure/ imports from use-cases/ is an interface it implements.
const interfaces = new Set([...targetsOf(infrastructure)].filter((stem) => layerOf(stem) === 'use-cases'));
const usedOutsideItsLayer = targetsOf(
    sources.filter((file) => layerOf(file) !== 'infrastructure'),
    ({ isTypeOnly }) => !isTypeOnly,
);
const implementsAnInterface = (file: string): boolean =>
    (imports.get(file) ?? []).some(({ target }) => interfaces.has(target));

const problemOf = (file: string): string | undefined => {
    const stem = stemOf(file);
    const layer = layerOf(file);
    if (layer === 'use-cases' && interfaces.has(stem) && !hasSpec(file, '.contract')) {
        return 'an interface has a contract spec, run against the fake and every implementation';
    }
    if (
        layer === 'infrastructure' &&
        (implementsAnInterface(file) || usedOutsideItsLayer.has(stem)) &&
        !hasSpec(file, '.integration') &&
        !underContract.has(stem)
    ) {
        return 'a module of infrastructure/ has an integration spec, or a contract spec that runs against it';
    }
    if (layer === 'api' && ROUTE.test(file) && !hasSpec(file, '.functional')) {
        return 'a route file has a functional spec';
    }
    if (layer === 'ui' && HOOK.test(file) && !hasSpec(file, '')) {
        return 'a hook has a spec';
    }
    return undefined;
};

let found = 0;
for (const file of sources) {
    const problem = problemOf(file);
    if (problem !== undefined) {
        found += 1;
        console.error(`error  ${file}: no spec at its level: ${problem}`);
    }
}
if (found > 0) {
    console.error(`\n${found} module(s) without a spec at their level`);
    process.exitCode = 1;
}
