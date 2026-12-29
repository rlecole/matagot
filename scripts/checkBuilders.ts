// Fails when a type has more than one test builder: two builders in the project that return the same type.
// A builder is a function named like `aSession` or `anOrder`, wherever it is declared.
// The compiler gives the type each one returns, declared or not. A type is told by its name and the file
// that declares it, so two types of the same name stay apart. A type alias that a builder declares it returns
// counts under its own name: two types inferred from schemas of the same shape (`z.infer<…>`) stay apart.
// Checks the files of every tsconfig.json of the project and of the projects each one references. It fails
// when it finds none, or when one cannot be read.
// It cannot see:
// - a builder under another kind of name (`buildSession`), or written as a method or a property;
// - a builder that returns a type with no name: an object written in place, or the object a builder with no
//   declared return type gives back;
// - a builder that returns a primitive, a union with no name, or a built-in type (an array, a promise,
//   `Partial<…>`);
// - the other signatures of an overloaded builder: the first one counts;
// - that two types inferred from schemas of the same shape differ, when their builders do not declare them
//   by name as what they return: it reports them as one type;
// - a file that no tsconfig.json includes, and a tsconfig file under another name that none references.
import { relative } from 'node:path';
import ts from 'typescript';

const BUILDER_NAME = /^an?[A-Z]/;

interface Builder {
    name: string;
    file: string;
    position: number;
    builtType: string;
    builtTypeFile: string;
}

const pathOf = (file: ts.SourceFile): string => relative(process.cwd(), file.fileName);

// The type alias a return type names, with no type argument. The compiler cannot tell it: it gives a type
// inferred from a schema the alias of the library, whatever the project calls it.
// An alias of another name (`type Visit = Session`) is left to the compiler, which sees through it.
const aliasNamedBy = (returned: ts.TypeNode | undefined, checker: ts.TypeChecker): ts.Symbol | undefined => {
    if (!returned || !ts.isTypeReferenceNode(returned) || returned.typeArguments) {
        return undefined;
    }
    const named = checker.getSymbolAtLocation(returned.typeName);
    const isImported = named?.declarations?.some((one) => ts.isImportSpecifier(one) || ts.isImportClause(one));
    const alias = named && isImported ? checker.getAliasedSymbol(named) : named;
    const declaration = alias?.declarations?.at(0);
    if (!declaration || !ts.isTypeAliasDeclaration(declaration)) {
        return undefined;
    }
    const isAnotherName = ts.isTypeReferenceNode(declaration.type) && !declaration.type.typeArguments;
    return isAnotherName ? aliasNamedBy(declaration.type, checker) : alias;
};

const builderOf = (name: ts.Identifier, program: ts.Program): Builder[] => {
    const checker = program.getTypeChecker();
    const symbol = checker.getSymbolAtLocation(name);
    // The first declaration: the signatures of an overloaded builder are one builder.
    const declared = symbol?.declarations?.at(0);
    const signature = symbol && checker.getTypeOfSymbolAtLocation(symbol, name).getCallSignatures().at(0);
    const built = signature?.getReturnType();
    const signed = signature?.declaration;
    const alias = aliasNamedBy(signed && !ts.isJSDocSignature(signed) ? signed.type : undefined, checker);
    const builtDeclaration = (alias ?? built?.aliasSymbol ?? built?.getSymbol())?.declarations?.at(0);
    if (
        !declared ||
        !built ||
        !builtDeclaration ||
        ts.isTypeLiteralNode(builtDeclaration) ||
        ts.isObjectLiteralExpression(builtDeclaration) ||
        program.isSourceFileDefaultLibrary(builtDeclaration.getSourceFile())
    ) {
        return [];
    }
    return [
        {
            name: name.text,
            file: pathOf(declared.getSourceFile()),
            position: declared.getStart(),
            builtType: alias?.name ?? checker.typeToString(built),
            builtTypeFile: pathOf(builtDeclaration.getSourceFile()),
        },
    ];
};

const buildersIn = (node: ts.Node, program: ts.Program): Builder[] => {
    const found: Builder[] = [];
    const isDeclaration = ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node);
    if (isDeclaration && node.name && ts.isIdentifier(node.name) && BUILDER_NAME.test(node.name.text)) {
        found.push(...builderOf(node.name, program));
    }
    node.forEachChild((child) => {
        found.push(...buildersIn(child, program));
    });
    return found;
};

const tsconfigs = ts.sys.readDirectory(process.cwd(), ['.json'], undefined, ['**/tsconfig.json']);
const unread: string[] = tsconfigs.length > 0 ? [] : ['no tsconfig.json in the project'];
// Keyed by where the builder is declared: two tsconfig files that include it count it once.
const builders = new Map<string, Builder>();
// The list grows as it is read: a tsconfig adds the projects it references.
for (const tsconfig of tsconfigs) {
    const errors: ts.Diagnostic[] = [];
    const parsed = ts.getParsedCommandLineOfConfigFile(tsconfig, undefined, {
        ...ts.sys,
        onUnRecoverableConfigFileDiagnostic: (error) => {
            errors.push(error);
        },
    });
    errors.push(...(parsed?.errors ?? []));
    for (const error of errors) {
        unread.push(`${relative(process.cwd(), tsconfig)}: ${ts.flattenDiagnosticMessageText(error.messageText, ' ')}`);
    }
    const referenced = (parsed?.projectReferences ?? []).map(ts.resolveProjectReferencePath);
    // Each one once: two projects that reference each other would never end.
    tsconfigs.push(...referenced.filter((reference) => !tsconfigs.includes(reference)));
    const program = ts.createProgram(parsed?.fileNames ?? [], parsed?.options ?? {});
    for (const file of program.getRootFileNames().flatMap((root) => program.getSourceFile(root) ?? [])) {
        for (const builder of buildersIn(file, program)) {
            builders.set(`${builder.file}:${builder.position}`, builder);
        }
    }
}

const byType = new Map<string, Builder[]>();
const inOrder = [...builders.values()].sort(
    (one, other) => one.file.localeCompare(other.file) || one.position - other.position,
);
for (const builder of inOrder) {
    const type = `${builder.builtTypeFile}:${builder.builtType}`;
    byType.set(type, [...(byType.get(type) ?? []), builder]);
}
const duplicates = [...byType.values()].filter((ofOneType) => ofOneType.length > 1);

for (const problem of unread) {
    console.error(`error  ${problem}`);
}
for (const ofOneType of duplicates) {
    const names = ofOneType.map(({ name, file }) => `${name} (${file})`).join(', ');
    console.error(`error  ${ofOneType[0].builtType} has ${ofOneType.length} builders: ${names}`);
}
if (unread.length > 0) {
    console.error(`\n${unread.length} tsconfig problem(s): the builders could not all be read`);
    process.exitCode = 1;
}
if (duplicates.length > 0) {
    console.error(`\n${duplicates.length} type(s) with more than one builder: keep one, import it in the test files`);
    process.exitCode = 1;
}
