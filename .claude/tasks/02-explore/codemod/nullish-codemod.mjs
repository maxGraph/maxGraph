#!/usr/bin/env node
/*
One-off codemod of the nullish management task: finds every loose comparison with `null` or `undefined`
(`x == null`, `x != null`, `null != x`, `x == undefined`...) and classifies it with the rule of
`.claude/rules/architecture/coding-practices.md`, using the type checker of TypeScript.

Usage, from any directory:
  node nullish-codemod.mjs --root <repository or worktree> [--project packages/core/tsconfig.json]
                           [--exclude <path>]... [--exclude-file <file listing paths>] [--json] [--write]
                           [--utils packages/core/src/internal/utils.ts] <path>...

<path> are files or folders, relative to --root, that limit the run. Without --write, nothing is written: the planned
change of each site is printed. With --write, the planned changes are applied, the `isNullish` import is added where
needed, and the run repeats until no planned site is left (a site nested in another one is applied on the next pass).
Run Prettier on the changed files afterwards.
*/
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

// ---------------------------------------------------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------------------------------------------------
const args = process.argv.slice(2);
const options = {
  root: process.cwd(),
  project: 'packages/core/tsconfig.json',
  excludes: [],
  json: false,
  write: false,
  utils: 'packages/core/src/internal/utils.ts',
  paths: [],
};
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--root') options.root = path.resolve(args[++i]);
  else if (arg === '--project') options.project = args[++i];
  else if (arg === '--exclude') options.excludes.push(args[++i]);
  else if (arg === '--exclude-file')
    options.excludes.push(
      ...fs
        .readFileSync(args[++i], 'utf8')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#'))
    );
  else if (arg === '--json') options.json = true;
  else if (arg === '--write') options.write = true;
  else if (arg === '--utils') options.utils = args[++i];
  else if (arg === '--help' || arg === '-h') {
    console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]);
    process.exit(0);
  } else options.paths.push(arg);
}

// The TypeScript of the analysed repository, so that the types match what its build sees
const ts = createRequire(path.join(options.root, 'package.json'))('typescript');

const toAbsolute = (p) => path.resolve(options.root, p);
const includedPaths = options.paths.map(toAbsolute);
const excludedPaths = options.excludes.map(toAbsolute);
const isUnder = (file, base) => file === base || file.startsWith(base + path.sep);
const isSelected = (file) =>
  (includedPaths.length === 0 || includedPaths.some((base) => isUnder(file, base))) &&
  !excludedPaths.some((base) => isUnder(file, base));

// ---------------------------------------------------------------------------------------------------------------------
// Program
// ---------------------------------------------------------------------------------------------------------------------
const configPath = toAbsolute(options.project);
const parsedConfig = ts.getParsedCommandLineOfConfigFile(
  configPath,
  {},
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (d) => {
      throw new Error(ts.flattenDiagnosticMessageText(d.messageText, '\n'));
    },
  }
);
// Recreated on each pass of the write mode, so that the types reflect the rewritten code
let checker;
const createProgram = () => {
  const program = ts.createProgram({
    rootNames: parsedConfig.fileNames,
    options: parsedConfig.options,
  });
  checker = program.getTypeChecker();
  return program;
};

// ---------------------------------------------------------------------------------------------------------------------
// Classification
// ---------------------------------------------------------------------------------------------------------------------
const NULLISH_FLAGS = ts.TypeFlags.Null | ts.TypeFlags.Undefined | ts.TypeFlags.Void;
const FALSY_CAPABLE_FLAGS =
  ts.TypeFlags.Any |
  ts.TypeFlags.Unknown |
  ts.TypeFlags.StringLike |
  ts.TypeFlags.NumberLike |
  ts.TypeFlags.BigIntLike |
  ts.TypeFlags.BooleanLike |
  ts.TypeFlags.TypeParameter |
  ts.TypeFlags.Index |
  ts.TypeFlags.IndexedAccess |
  ts.TypeFlags.Conditional |
  ts.TypeFlags.Substitution;

const isNullLiteral = (node) => node.kind === ts.SyntaxKind.NullKeyword;
const isUndefinedIdentifier = (node) =>
  ts.isIdentifier(node) && node.text === 'undefined';
const isNullishLiteral = (node) => isNullLiteral(node) || isUndefinedIdentifier(node);

const constituentsOf = (type) => (type.isUnion() ? type.types : [type]);

/** Why a non-nullish constituent may be falsy, or null when it never is. */
function falsyReason(type) {
  // A literal is falsy-capable only when it is the falsy value itself: 'north' or 1 never are, '' or 0 or false are
  if (type.isStringLiteral() || type.isNumberLiteral())
    return type.value === '' || type.value === 0 ? checker.typeToString(type) : null;
  if (type.flags & ts.TypeFlags.BooleanLiteral) {
    const name = checker.typeToString(type);
    return name === 'true' ? null : name;
  }
  if (type.flags & ts.TypeFlags.BigIntLiteral)
    return type.value.base10Value === '0' ? checker.typeToString(type) : null;
  if (type.flags & FALSY_CAPABLE_FLAGS) return checker.typeToString(type);
  if (type.isIntersection()) {
    const reasons = type.types.map(falsyReason).filter(Boolean);
    // An intersection is falsy-capable only when every part is (string & {brand: x} is a string)
    return reasons.length === type.types.length ? reasons.join(' & ') : null;
  }
  if (type.flags & ts.TypeFlags.Object) {
    // `{}` and `Object` accept primitives, 0 and '' included
    const isEmpty =
      checker.getPropertiesOfType(type).length === 0 &&
      type.getCallSignatures().length === 0 &&
      type.getConstructSignatures().length === 0 &&
      !checker.getIndexInfosOfType(type).length;
    const name = checker.typeToString(type);
    if (isEmpty || name === 'Object') return `${name} (accepts primitives)`;
    return null;
  }
  if (type.flags & (ts.TypeFlags.NonPrimitive | ts.TypeFlags.ESSymbolLike)) return null;
  return `${checker.typeToString(type)} (unhandled type flags ${type.flags})`;
}

/** A `x != null` used where only its truthiness matters can become `x`; elsewhere its boolean value is used. */
function isBooleanContext(node) {
  const parent = node.parent;
  if (ts.isParenthesizedExpression(parent)) return isBooleanContext(parent);
  if (ts.isIfStatement(parent) || ts.isWhileStatement(parent) || ts.isDoStatement(parent))
    return parent.expression === node;
  if (ts.isForStatement(parent)) return parent.condition === node;
  // A branch of a conditional is only tested when the conditional itself is
  if (ts.isConditionalExpression(parent))
    return parent.condition === node || isBooleanContext(parent);
  if (
    ts.isPrefixUnaryExpression(parent) &&
    parent.operator === ts.SyntaxKind.ExclamationToken
  )
    return true;
  if (
    ts.isBinaryExpression(parent) &&
    (parent.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ||
      parent.operatorToken.kind === ts.SyntaxKind.BarBarToken)
  ) {
    // The left operand of && or || is only tested; the right one is the value of the whole expression
    return parent.left === node || isBooleanContext(parent);
  }
  return false;
}

/** `!x` needs parentheses unless x is a unary or member/call/primary expression. */
function needsParenthesesUnderNot(node) {
  return !(
    ts.isIdentifier(node) ||
    ts.isPropertyAccessExpression(node) ||
    ts.isElementAccessExpression(node) ||
    ts.isCallExpression(node) ||
    ts.isParenthesizedExpression(node) ||
    ts.isNonNullExpression(node) ||
    node.kind === ts.SyntaxKind.ThisKeyword ||
    ts.isPrefixUnaryExpression(node)
  );
}

function classify(node, sourceFile) {
  const isNegated = node.operatorToken.kind === ts.SyntaxKind.ExclamationEqualsToken;
  const operand = isNullishLiteral(node.right) ? node.left : node.right;
  const operandText = operand.getText(sourceFile);
  const type = checker.getTypeAtLocation(operand);
  const typeText = checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation);
  const site = {
    file: path.relative(options.root, sourceFile.fileName),
    line: sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1,
    original: node.getText(sourceFile),
    type: typeText,
    fileName: sourceFile.fileName,
    start: node.getStart(sourceFile),
    end: node.getEnd(),
  };

  if (type.flags & ts.TypeFlags.Never)
    return {
      ...site,
      kind: 'unclassified',
      reason: 'operand typed never, check its declared type by hand',
    };
  const nonNullish = constituentsOf(type).filter((t) => !(t.flags & NULLISH_FLAGS));
  if (nonNullish.length === 0)
    return { ...site, kind: 'unclassified', reason: 'operand is always nullish' };

  const reasons = nonNullish.map(falsyReason).filter(Boolean);
  if (reasons.length > 0) {
    return {
      ...site,
      kind: 'isNullish',
      reason: `falsy-capable: ${[...new Set(reasons)].join(', ')}`,
      replacement: `${isNegated ? '!' : ''}isNullish(${operandText})`,
    };
  }

  const wrapped = needsParenthesesUnderNot(operand) ? `(${operandText})` : operandText;
  if (!isNegated) return { ...site, kind: 'truthiness', replacement: `!${wrapped}` };
  if (isBooleanContext(node))
    return { ...site, kind: 'truthiness', replacement: operandText };
  // `x != null` used as a value: `x` would change the value (an object instead of `true`)
  return {
    ...site,
    kind: 'truthiness-value',
    reason: 'boolean value used',
    replacement: `!!${wrapped}`,
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Walk
// ---------------------------------------------------------------------------------------------------------------------
function analyse() {
  const program = createProgram();
  const sites = [];
  for (const sourceFile of program.getSourceFiles()) {
    if (sourceFile.isDeclarationFile || !isSelected(path.resolve(sourceFile.fileName)))
      continue;
    const visit = (node) => {
      if (
        ts.isBinaryExpression(node) &&
        (node.operatorToken.kind === ts.SyntaxKind.EqualsEqualsToken ||
          node.operatorToken.kind === ts.SyntaxKind.ExclamationEqualsToken) &&
        (isNullishLiteral(node.left) || isNullishLiteral(node.right))
      ) {
        sites.push(classify(node, sourceFile));
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }
  return { program, sites };
}

// ---------------------------------------------------------------------------------------------------------------------
// Write
// ---------------------------------------------------------------------------------------------------------------------
const utilsPath = toAbsolute(options.utils);
const withoutExtension = (p) => p.replace(/\.[cm]?[jt]s$/, '');

/** The edit adding `isNullish` to the import of the internal utils, or null when it is already imported. */
function isNullishImportEdit(sourceFile) {
  const fileName = path.resolve(sourceFile.fileName);
  if (withoutExtension(fileName) === withoutExtension(utilsPath)) return null;
  const imports = sourceFile.statements.filter(ts.isImportDeclaration);
  const utilsImport = imports.find(
    (declaration) =>
      !declaration.importClause?.isTypeOnly &&
      ts.isStringLiteral(declaration.moduleSpecifier) &&
      declaration.moduleSpecifier.text.startsWith('.') &&
      withoutExtension(
        path.resolve(path.dirname(fileName), declaration.moduleSpecifier.text)
      ) === withoutExtension(utilsPath)
  );
  const namedImports = utilsImport?.importClause?.namedBindings;
  if (namedImports && ts.isNamedImports(namedImports)) {
    const names = namedImports.elements.map((element) => element.name.text);
    if (names.includes('isNullish')) return null;
    // Keep the existing order, insert before the first name sorting after it
    const next = namedImports.elements.find(
      (element) => element.name.text.localeCompare('isNullish') > 0
    );
    if (next) {
      const position = next.getStart(sourceFile);
      return { start: position, end: position, text: 'isNullish, ' };
    }
    const last = namedImports.elements[namedImports.elements.length - 1];
    return { start: last.getEnd(), end: last.getEnd(), text: ', isNullish' };
  }
  let specifier = path
    .relative(path.dirname(fileName), withoutExtension(utilsPath))
    .split(path.sep)
    .join('/');
  if (!specifier.startsWith('.')) specifier = `./${specifier}`;
  const line = `import { isNullish } from '${specifier}.js';`;
  const lastImport = imports[imports.length - 1];
  if (lastImport)
    return { start: lastImport.getEnd(), end: lastImport.getEnd(), text: `\n${line}` };
  const firstStatement = sourceFile.statements[0];
  const position = firstStatement ? firstStatement.getStart(sourceFile) : 0;
  return { start: position, end: position, text: `${line}\n\n` };
}

/** Applies the planned sites of one pass; returns the number of sites applied and the changed files. */
function applyPass(program, sites) {
  const planned = sites.filter((site) => site.replacement);
  const byFile = new Map();
  for (const site of planned) {
    if (!byFile.has(site.fileName)) byFile.set(site.fileName, []);
    byFile.get(site.fileName).push(site);
  }
  let applied = 0;
  const changedFiles = [];
  for (const [fileName, fileSites] of byFile) {
    // A site inside another planned site is left for the next pass, the outer replacement embeds its original text
    const outermost = fileSites.filter(
      (site) =>
        !fileSites.some(
          (other) => other !== site && other.start <= site.start && site.end <= other.end
        )
    );
    const edits = outermost.map((site) => ({
      start: site.start,
      end: site.end,
      text: site.replacement,
    }));
    if (outermost.some((site) => site.kind === 'isNullish')) {
      const importEdit = isNullishImportEdit(program.getSourceFile(fileName));
      if (importEdit) edits.push(importEdit);
    }
    let text = fs.readFileSync(fileName, 'utf8');
    for (const edit of edits.sort((a, b) => b.start - a.start)) {
      text = text.slice(0, edit.start) + edit.text + text.slice(edit.end);
    }
    fs.writeFileSync(fileName, text);
    applied += outermost.length;
    changedFiles.push(path.relative(options.root, fileName));
  }
  return { applied, changedFiles };
}

// ---------------------------------------------------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------------------------------------------------
function report(sites) {
  if (options.json) {
    console.log(
      JSON.stringify(
        sites.map(({ fileName, start, end, ...site }) => site),
        null,
        2
      )
    );
    return;
  }
  const byKind = {};
  for (const site of sites) byKind[site.kind] = (byKind[site.kind] ?? 0) + 1;
  for (const site of sites) {
    const change = site.replacement
      ? `${site.original}  =>  ${site.replacement}`
      : site.original;
    const detail = site.reason ? ` [${site.reason}]` : '';
    console.log(
      `${site.file}:${site.line}  ${site.kind.padEnd(16)} ${change}  : ${site.type}${detail}`
    );
  }
  console.log(
    `\n${sites.length} sites: ${Object.entries(byKind)
      .map(([k, v]) => `${k} ${v}`)
      .join(', ')}`
  );
}

// ---------------------------------------------------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------------------------------------------------
if (!options.write) {
  report(analyse().sites);
} else {
  const MAX_PASSES = 5;
  const changed = new Set();
  let { program, sites } = analyse();
  for (
    let pass = 1;
    pass <= MAX_PASSES && sites.some((site) => site.replacement);
    pass++
  ) {
    const { applied, changedFiles } = applyPass(program, sites);
    changedFiles.forEach((file) => changed.add(file));
    console.log(
      `pass ${pass}: ${applied} sites rewritten in ${changedFiles.length} files`
    );
    ({ program, sites } = analyse());
  }
  console.log('\nLeft for a manual review:');
  report(sites);
  console.log(
    `\nChanged files (run Prettier on them):\n${[...changed].sort().join('\n')}`
  );
}
