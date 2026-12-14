# Decisions: fix of the recursive resize with unset resizeWidth / resizeHeight (issue 1344)

Decisions taken in autonomous mode, that the user could have answered differently.

## 1. A relative child vertex is locked, so the "true scales even a relative geometry" row is tested with an unlocked graph

- **Question**: the issue table says `resizeWidth: true` scales a child "even for a relative geometry", but in practice
  `isCellLocked` returns `true` for a vertex with a relative geometry, so `isCellResizable` is `false` and `scaleCell`
  restores the original size whatever the style. Should this lock be changed?
- **Options**: (a) keep the lock and test the style table with `isCellLocked` overridden to `false`, plus one test pinning
  the default lock; (b) change `isCellLocked` so that the style can resize a relative vertex.
- **Choice**: (a). mxGraph 4.2.2 has the same `isCellLocked` (relative vertex = locked), so this is inherited behaviour,
  not a migration regression, and out of the scope of the issue.
- **Undo**: drop the `unlockCells` parameter and the "locked by default" test in `CellsMixin.test.ts`.

## 2. Unset check written with `isNullish` and truthiness on the value

- **Question**: how to read the three states.
- **Options**: `=== true` / `=== false`; `!isNullish(v)` then truthiness.
- **Choice**: `!isNullish(v)` then truthiness, per `.claude/rules/architecture/coding-practices.md`, and so that a `0` or
  `1` number coming from a non boolean source still behaves as `false` / `true`, as `== '0'` / `== '1'` did in mxGraph.

## 3. CHANGELOG entry under Behavior Changes

- **Question**: a plain fix gets no CHANGELOG entry; does this one need one?
- **Options**: no entry; an entry under `Behavior Changes`; an entry under `Other Changes`.
- **Choice**: `Behavior Changes`, as the issue asks: applications enabling `recursiveResize` see their children scaled
  where they were only moved, and must set `resizeWidth: false` and `resizeHeight: false` to keep the previous result.
  Not TypeScript only, it is a runtime change.
- **Undo**: remove the `Behavior Changes` block of the `Unreleased` section of `CHANGELOG.md`.

## 4. JSDoc of resizeWidth and resizeHeight: `@default false` removed

- **Choice**: describe the three states and the lock of relative vertices instead of a default, since unset is now a
  state of its own (mxGraph documented "Default is not defined").

## 5. Review cycle 1: findings declined

- String values `'0'` / `'false'` in `resizeWidth` are truthy and scale the child. Declined: the style is typed
  `boolean`, the XML deserialization converts `0` / `1` to numbers (now pinned by a test), and the truthiness was
  already there before the fix. Undo: compare with `=== '0'`-like checks in `scaleCell` if hand-built string styles
  must be supported.
- No test for an edge child under a recursively resized parent. Declined: the edge path of `scaleCell` is unchanged
  (edge geometries have no size, `geo.scale` handles the points).
- `{@link aspect}` unqualified in the JSDoc of `CellStateStyle`. Declined: sibling links of this form are already used
  in `types.ts` (for example `{@link arcSize}`).
- CHANGELOG not listing the other reasons why a child keeps its size (`cellsLocked`, `resizable: false`). Declined:
  unchanged behaviour, the entry only covers what changes.

## 6. Pull request title and label

- **Title**: `fix(graph): scale the children with unset resizeWidth on recursive resize`, the subject of the first
  commit. Not validated by the user (autonomous mode). Undo: `gh pr edit <N> --title`.
- **Label**: `bug` only, no milestone on the PR.

## 7. Local review: 4 cycles

- Cycle 1 (correctness, tests, docs), cycle 2 (tests, docs), cycles 3 and 4 (docs) on the JSDoc wording. Declined
  findings are listed in decision 5, plus: the tests nit asking a `test.each` for the single XML row (one row reads
  better as a plain test).

## 8. SonarCloud cognitive complexity of scaleCell

- **Question**: SonarCloud reported S3776 (complexity 18 > 15) on `scaleCell`. Fix, or accept in SonarCloud?
- **Choice**: fix with an early return, behaviour unchanged (reviewed by the correctness lens, cycle 5). Undo: revert
  the `refactor(graph): return early in scaleCell` commit.

## 9. Scratch PR description committed by mistake

- `PR_DESCRIPTION.md` was swept into a pushed commit by a `git add -A`. Since the PR is open, history is not rewritten:
  a follow-up commit removes it, and the squash merge brings nothing of it to `main`.
