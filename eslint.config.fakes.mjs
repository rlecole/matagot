// In a test file, an interface that has an in-memory fake is played by that fake, as it is. The rule refuses a
// spread of the fake with one of the interface's members written after it (by name, by a computed key or by
// another spread), an object literal written where the interface is expected, and a `vi.mock` of a module
// that declares the interface or exports what implements it.
// An interface is a type with a member declared as a method, or whose members are all functions: a type
// with data members and callbacks only is a record, and what builds it is a builder. It has a fake when a
// file of the `mocks/` folder beside it exports a value typed as the interface, a function that returns one
// or a class that implements it. A literal checked with `satisfies` counts as typed.
// The rule reads the types, so it needs the same tsconfig coverage as the other type-aware rules.
// It does not see: a literal with no type that is passed on later, a class written in the test file, a method
// replaced with `vi.spyOn`, `Object.assign` or an assignment, a literal written where a union is expected (an
// optional parameter included), a fake with neither a type nor `satisfies`, `vi.doMock`,
// `vi.mock(import(…))` and `jest.mock`.
import { dirname, join } from 'node:path/posix';
import ts from 'typescript';
import { TEST_FILES } from './eslint.config.restricted.mjs';

const isImplements = ({ token }) => token === ts.SyntaxKind.ImplementsKeyword;
const isSpread = ({ type }) => type === 'SpreadElement';
const isMethod = ({ declarations = [] }) => declarations.some(ts.isMethodSignature);
// The type a literal is checked against: `({ … }) satisfies T`.
const satisfied = ({ parent }) => {
    if (ts.isParenthesizedExpression(parent)) {
        return satisfied(parent);
    }
    return ts.isSatisfiesExpression(parent) ? [parent.type] : [];
};

const useTheFake = {
    meta: {
        type: 'problem',
        schema: [],
        messages: {
            replaced: '{{name}} has an in-memory fake: use it as it is, with none of its methods replaced.',
            stub: '{{name}} has an in-memory fake: use it, not a hand-written stub.',
            moduleMock: '{{name}} has an in-memory fake: pass it in, with no module mock.',
        },
    },
    create(context) {
        const { program, esTreeNodeToTSNodeMap } = context.sourceCode.parserServices;
        const checker = program.getTypeChecker();
        const typeAt = (node) => checker.getTypeAtLocation(esTreeNodeToTSNodeMap.get(node));
        const namesOf = (type) => type.getProperties().map(({ name }) => name);
        // The member names a property of a literal writes: its key, or every member of what it spreads.
        const writtenBy = (property) => {
            if (isSpread(property)) {
                return namesOf(typeAt(property.argument));
            }
            const { key, computed } = property;
            if (!computed) {
                return [key.name ?? String(key.value)];
            }
            const computedKey = typeAt(key);
            return computedKey.isStringLiteral() ? [computedKey.value] : [];
        };
        const membersOf = (declaration) => checker.getTypeAtLocation(declaration.name).getProperties();
        const exportsOf = (file) => {
            const module = checker.getSymbolAtLocation(file);
            return module === undefined ? [] : checker.getExportsOfModule(module);
        };

        // The named types a type is: its own, each member of an intersection, and what a class implements.
        const declarationsOf = (type) =>
            (type.isIntersection() ? type.types : [type])
                .flatMap((member) => (member.aliasSymbol ?? member.getSymbol())?.declarations ?? [])
                .flatMap((declaration) => {
                    if (ts.isObjectLiteralExpression(declaration)) {
                        return satisfied(declaration)
                            .map((node) => checker.getTypeAtLocation(node))
                            .flatMap(declarationsOf);
                    }
                    if (ts.isClassDeclaration(declaration)) {
                        const implemented = (declaration.heritageClauses ?? []).filter(isImplements);
                        return implemented
                            .flatMap(({ types }) => types)
                            .flatMap((node) => declarationsOf(checker.getTypeAtLocation(node)));
                    }
                    const isNamed = ts.isInterfaceDeclaration(declaration) || ts.isTypeAliasDeclaration(declaration);
                    return isNamed ? [declaration] : [];
                });
        const isInterface = (declaration) => {
            const members = membersOf(declaration);
            const isFunction = (member) =>
                checker.getNonNullableType(checker.getTypeOfSymbol(member)).getCallSignatures().length > 0;
            return members.some(isMethod) || (members.length > 0 && members.every(isFunction));
        };
        // What an export of a `mocks/` file gives: the value itself, what it returns, or what it builds.
        const givenBy = (exported) => {
            const value = checker.getTypeOfSymbol(exported);
            const built = [...value.getCallSignatures(), ...value.getConstructSignatures()];
            return [value, ...built.map((signature) => signature.getReturnType())].flatMap(declarationsOf);
        };
        const hasFake = (declaration) => {
            const folder = join(dirname(declaration.getSourceFile().fileName), 'mocks');
            return (
                isInterface(declaration) &&
                program
                    .getSourceFiles()
                    .filter(({ fileName }) => dirname(fileName) === folder)
                    .some((file) => exportsOf(file).flatMap(givenBy).includes(declaration))
            );
        };
        const fakedInterface = (type) => declarationsOf(type).find(hasFake);
        const report = (node, messageId, faked) => context.report({ node, messageId, data: { name: faked.name.text } });

        const moduleOf = (specifier) => {
            const { resolvedModule } = ts.resolveModuleName(
                specifier,
                context.filename,
                program.getCompilerOptions(),
                ts.sys,
            );
            return resolvedModule && program.getSourceFile(resolvedModule.resolvedFileName);
        };

        return {
            ObjectExpression(node) {
                const fakeOf = (property) =>
                    isSpread(property) ? fakedInterface(typeAt(property.argument)) : undefined;
                const at = node.properties.findIndex((property) => fakeOf(property) !== undefined);
                if (at !== -1) {
                    const spread = fakeOf(node.properties[at]);
                    const methods = membersOf(spread).map(({ name }) => name);
                    const written = node.properties.slice(at + 1).flatMap(writtenBy);
                    if (written.some((name) => methods.includes(name))) {
                        report(node, 'replaced', spread);
                    }
                    return;
                }
                const expected = checker.getContextualType(esTreeNodeToTSNodeMap.get(node));
                const stubbed = expected && fakedInterface(expected);
                if (stubbed !== undefined) {
                    report(node, 'stub', stubbed);
                }
            },
            "CallExpression[callee.object.name='vi'][callee.property.name='mock']"(node) {
                const [target] = node.arguments;
                const mocked = typeof target?.value === 'string' ? moduleOf(target.value) : undefined;
                const declared = mocked === undefined ? [] : exportsOf(mocked);
                const faked = declared
                    .flatMap((exported) => [
                        ...declarationsOf(checker.getDeclaredTypeOfSymbol(exported)),
                        ...givenBy(exported),
                    ])
                    .find(hasFake);
                if (faked !== undefined) {
                    report(node, 'moduleMock', faked);
                }
            },
        };
    },
};

export const fakes = [
    {
        files: TEST_FILES,
        plugins: { fakes: { rules: { 'use-the-fake': useTheFake } } },
        rules: { 'fakes/use-the-fake': 'error' },
    },
];
