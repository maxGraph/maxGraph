# Decisions taken without the user, issue #1210

## 1. How to pin the fix with a test

- **Question**: the bug is in the TypeScript declarations only, how should the failing test look?
- **Options**: (a) a `@ts-expect-error` on each property, caught by `npm run test-check`; (b) a runtime test only, which
  already passes since the properties never existed at runtime; (c) both in one test.
- **Choice**: (c), one test in `SelectionMixin.test.ts`. The `@ts-expect-error` directives are the red (unused
  directive errors in `test-check` before the fix), and the runtime part shows that single selection is configured on
  the selection model, as the issue tells users to do. The Jest part alone is a characterization, it has no red.
- **Undo**: drop the test, or keep only one of its halves.

## 2. CHANGELOG entry

- **Question**: does this fix get a CHANGELOG entry, and in which section?
- **Options**: none (plain fix); `Breaking Changes`; `Behavior Changes`; `Other Changes`.
- **Choice**: a `Behavior Changes` entry in `Unreleased`, marked TypeScript only. TypeScript code assigning or reading
  these properties stops compiling, so users have to adapt it, which is the rule for an entry, and the issue asks for a
  short note pointing to the selection model. Not `Breaking Changes`: the issue states it is not considered breaking,
  since nothing worked through these properties. The 0.25.2 section already lists a TypeScript only type change under
  `Behavior Changes`.
- **Undo**: remove the entry, or move it to `Other Changes`.

## 3. Unused properties of GraphSelectionModel left as they are

- **Question**: should `GraphSelectionModel.doneResource` and `updatingSelectionResource`, declared but never read,
  be removed in the same change?
- **Options**: remove them here; leave them for a separate issue.
- **Choice**: leave them. The issue scopes them out ("possibly for a separate issue"), they are public members of a
  class that do exist at runtime, so removing them is an API change of its own, and they are listed in the i18n
  resources.
- **Undo**: not applicable; to be handled in a follow-up issue if wanted.
