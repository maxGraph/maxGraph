---
paths:
  - "packages/core/src/**"
---
# Coding Practices: Core Package

## Import Extensions

ALWAYS include `.js` extensions in import statements. Enforced by linter.

## Zero Runtime Dependencies

The core package has zero third-party runtime dependencies. NEVER add new runtime dependencies, implement functionality directly.

## Null/Undefined Checks

Use `isNullish` from `internal/utils.js` when the value can be **falsy without being absent**, that is when its type
includes `number` or `string`, when it is `any` or `unknown`, and when it includes `boolean` and `false` must be
distinguished from absence (see the boolean case below). There, truthiness silently merges `0`, `''` and `false` into
"not set". `any` and `unknown` count as falsy-capable: nothing tells what they hold, a value read from a style, a user
object or an XML attribute can be `0` or `''`.

```typescript
import { isNullish } from '../internal/utils.js';

// VertexHandler.index is `number | null`, and 0 is a valid handle index
const index: number | null = handler.index;

if (isNullish(index)) { ... }       // Good
if (!isNullish(index)) { ... }      // Good, narrows `index` to `number`

if (!index) { ... }                 // Bad, treats the handle at index 0 as absent
if (index === null) { ... }         // Bad, misses undefined
if (index != null) { ... }          // Bad, correct but easy to misread as a typo for `!==`
```

For **object, array and function references**, plain truthiness says exactly the same thing, since such a value is never
falsy. Keep the short form.

```typescript
if (!handler) return;               // Good, a CellHandler is either absent or truthy
if (isNullish(handler)) return;     // Not wrong, just longer for no added safety
```

For a **boolean**, it depends on what absent means. Use `isNullish` when `undefined` must not behave like `false`, for
instance when an unset style falls back to a computed default; use truthiness when absent simply means `false`.

```typescript
// Good, `orthogonal` unset means "ask the EdgeStyleRegistry", not "not orthogonal"
const orthogonal = edge.style.orthogonal;
if (!isNullish(orthogonal)) {
  return orthogonal;
}
return EdgeStyleRegistry.isOrthogonal(this.view.getEdgeStyle(edge));
```

A style property documented `@default true` is the most frequent trap: truthiness reads it as `false` when unset.
`foldable`, `editable` and `entryPerimeter` were fixed for that reason, and `pointerEvents` and `anchorPointDirection`
still had it after the migration. Read such a property with its default.

```typescript
if (style.anchorPointDirection ?? true) { ... }   // Good, unset means the documented default
if (style.anchorPointDirection) { ... }           // Bad, unset behaves as false
```

### `||` defaults are not nullish defaults

`x || d` replaces every falsy value, `x ?? d` only `null` and `undefined`. Use `??` in new code. In existing code,
switching one to the other changes the behaviour for `0`, `''` and `false`, so it is a behaviour change to decide and
test, never part of a mechanical cleanup. Many come from mxGraph as is (`from || 100` in `Effects`, `rows || 2` in
`MaxForm`); `x || 0` and `x ?? 0` agree for every number except `NaN`, which `||` replaces and `??` keeps, and `-0`,
which `||` turns into `0`.

### When null and undefined must stay distinct

A few places give `null` and `undefined` different meanings on purpose. Keep the strict comparison there, with a
comment saying why:

- `Stylesheet.getCellStyle` merges a cell style key only when it is `!== undefined`: a `null` value overrides the
  stylesheet default, an absent one does not.
- `setStyleFlag` in `util/styleUtils.ts` treats an `undefined` value as a third state.
- Feature detection on browser objects (`evt.mozInputSource !== undefined`) is not a nullish check.

Why the helper rather than the built-in operators, once a nullish check is needed:

- `=== null` and `=== undefined` each cover only half of nullish, so they silently drift when a signature later widens
  from `T | null` to `T | null | undefined`.
- `isNullish` is a type guard (`v is null | undefined`), so `!isNullish(x)` narrows `x` for the compiler. Hand-written
  comparisons narrow too, but only when written exactly right.
- One spelling removes the "is this `!=` deliberate or a typo?" question.

No linter enforces this yet. `eqeqeq` would catch `== null` and `!= null` without type information;
`@typescript-eslint/strict-boolean-expressions` would catch the truthiness checks on falsy-capable types, but needs
type-aware linting.

Exception: keep `?.` and `??` where they apply. They already have nullish semantics and are clearer than an explicit
check.

```typescript
const points = geo?.points ?? undefined;   // Good, no isNullish needed
```

To give a variable a default when it is absent, use `??=` rather than repeating the variable, also for a boolean
default. For a `?? false` that is not a self-assignment, `!!x` gives the same result when `x` is a boolean, nullable or
not; keep `?? false` when `x` can hold another value, since `??` returns that value where `!!` turns it into a boolean.

```typescript
directed ??= true;                         // Good
directed = directed ?? true;               // Bad, the variable written twice
directed = !!directed;                     // Bad for a default: reads as a conversion of any value
return !!style.orthogonal;                 // Good, orthogonal is a boolean
return style.orthogonal ?? false;          // Not wrong, just longer
```

## Logging

Use `log()` from `internal/utils.js`. NEVER access `GlobalConfig.logger` directly.

```typescript
import { log } from '../internal/utils.js';
log().warn('Something unexpected happened');
```

## Internationalization

Use `translate()` and `isI18nEnabled()` from `internal/i18n-utils.js`. NEVER access `GlobalConfig.i18n` directly.

## Source Folder Naming

- Use **singular** form: `handler/` not `handlers/`
- Use **kebab-case**: `my-feature/` not `myFeature/`

## Plugin ID Naming

Applies to new plugins in `packages/core/src/view/plugin/` and the `BuiltinPluginId` union in `types.ts`.

- Use **kebab-case** for multi-word ids: `'image-bundle'`, not `'imageBundle'` or `'ImageBundlePlugin'`.
- Single-word ids stay lowercase: `'fit'`.
- Do NOT suffix with `Plugin` or `Handler`: the id is not the class name. Class names use `PascalCase` and end in `Plugin`: `ImageBundlePlugin`, `FitPlugin`.
- Prefer precise scope over generic names: `'image-bundle'` is better than `'image'` when the plugin only deals with image bundles, because it reserves the broader namespace for future plugins.
- Legacy handler plugins (`'ConnectionHandler'`, `'PanningHandler'`, etc., defined in `BuiltinPluginId`) predate this convention and are kept for backwards compatibility; do NOT use them as a template.

## Key Lint Rules

- `no-console: error`: use `log()` utility instead
- `no-eval: error`
- Const enums are forbidden, use regular enums
- File extensions required in imports (`n/file-extension-in-import`)

## Formatting

Handled automatically by Prettier. See `.prettierrc` for the configured options.

## TypeScript

### Type-Only Imports

Use `import type` when an import is used only as a type annotation (not at runtime). This avoids accidental runtime bundle inclusion.

```typescript
import type { Logger } from '../types.js';  // Good: type-only
import { Logger } from '../types.js';       // Bad: if Logger is only used as type
```

### Explicit Return Types

ALWAYS declare explicit return types on exported functions and all class methods, including private methods, getters, and setters. This:
- improves IDE introspection (hover/signature help shows the type immediately, without re-inferring),
- speeds up TypeScript inference: the compiler reuses the declared type instead of recomputing it at every call site, which matters as the file count grows,
- pins the contract against accidental drift when the body changes (a refactor that silently widens the return type will fail at the declaration, not at distant callers).

```typescript
isSelected(cell: Cell): boolean {            // Good
  return this.cells.includes(cell);
}

isSelected(cell: Cell) {                     // Bad: return type implicit
  return this.cells.includes(cell);
}
```

Arrow callbacks (e.g. `cells.filter((cell) => ...)`) MAY rely on inference when the type is obvious from a single return.

## XML Parsing

ALWAYS use `parseXml()` from `xmlUtils.js` instead of calling `DOMParser` directly.

```typescript
import { parseXml } from '../util/xmlUtils.js';
const doc = parseXml(xmlString);  // Good
const doc = new DOMParser().parseFromString(xmlString, 'text/xml');  // Bad
```

## Memory Leak Prevention in destroy()

All `destroy()` methods MUST clean up:
- Remove event listeners
- Nullify object references
- Remove DOM elements created by the component
Missing cleanup causes memory leaks.
