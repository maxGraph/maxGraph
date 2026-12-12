# Implementation Plan: improve the internal nullish management

- **Written with**: Claude Code (Claude Opus 5.5)
- **Input**: [`explore.md`](./explore.md), and the decisions recorded in its section 10
- **Date**: 2026-11-29

## Overview

The work is a programme of small pull requests, not one change. It goes in five streams, run in the order of the
"Sequence" section:

1. **This branch**: the task files, and the rule update (already committed) unless another PR lands it first, see
   "Where the rule update lands". Its PR carries no code change.
2. **Issues**: one umbrella issue for the modernisation, one issue per bug found (B1 to B5), linked as sub-issues.
3. **Bug fixes**: one PR per bug, failing test first.
4. **Characterization tests**: separate PRs adding tests to the poorly covered folders, merged before their folder PR.
5. **Folder PRs**: one folder (or a group of small folders) per PR, replacing the `== null` / `!= null` checks, the
   strict ones that do not need to stay strict, and the guards that `?.` / `??` express better, then enabling
   `eqeqeq` on that folder.

Decisions applied (from `explore.md` section 10 and the answers given when the plan started):

- One issue per bug, each a sub-issue of the umbrella issue. Each says it was found by a systematic analysis.
- `?.` / `??` in the same PRs as the null checks.
- Characterization tests in separate PRs.
- B2 aligned with mxGraph, after the investigations listed in `explore.md`.
- `eqeqeq` enabled per folder in each folder PR, globally in the last one.
- The PRs extracting `AbstractGraph` members (#1132, #1134, #1135, #1136) are merged before any work on the files they
  touch. For #1231, the work waits **only for the files it touches**; the rest of each folder goes ahead.

## Dependencies

### Files waiting for an open PR

No work on these files until the PR is merged (or closed). A folder PR skips them, and they are handled by a
catch-up PR in phase 6.

| PR | Files of `packages/core/src` |
|---|---|
| #1132, #1134, #1135, #1136 (mandatory) | `view/AbstractGraph.ts`; `view/mixin/` `CellsMixin`, `OverlaysMixin`, `ValidationMixin`, `LabelMixin`, `OrderMixin`, `PageMixin`, `PageBreaksMixin`, `PanningMixin`, `GroupingMixin` (with their `.type.ts`), `_graph-mixins-apply.ts`, `_graph-mixins-types.ts` |
| #1231 | `editor/` `Editor`, `EditorKeyHandler`, `EditorToolbar`; `gui/` `MaxLog`, `MaxPopupMenu`, `MaxToolbar`, `MaxWindow`; `index.ts`; `util/Clipboard.ts`; `view/` `AbstractGraph`, `GraphDataModel`, `GraphSelectionModel`, `GraphView`; `view/animate/` `Animation`, `Effects`, `Morphing`; `view/cell/` `CellHighlight`, `CellMarker`, `CellOverlay`, `CellRenderer`; `view/event/` `EventSource`, `InternalEvent`; `view/handler/` `ConstraintHandler`, `EdgeHandler`, `VertexHandler`; `view/layout/` `LayoutManager`, `ParallelEdgeLayout`, `SwimlaneManager`; `view/mixin/` `CellsMixin`, `ConnectionsMixin`, `EdgeMixin`, `EditingMixin`, `EventsMixin`, `FoldingMixin`, `GroupingMixin`, `OrderMixin`, `OverlaysMixin`, `PanningMixin` (with their `.type.ts`) and `LabelMixin.type.ts`; `view/other/` `AutoSaveManager`, `DragSource`, `Outline`, `PanningManager`; `view/plugin/` `CellEditorHandler`, `ConnectionHandler`, `PanningHandler`, `PopupMenuHandler`, `RubberBandHandler`, `SelectionCellsHandler`, `SelectionHandler`; `view/undoable-change/` `CurrentRootChange`, `SelectionChange`, `UndoManager`, `UndoableEdit` |

Re-list the files of each PR with `gh pr view <N> -R maxGraph/maxGraph --json files` before starting a folder: the
drafts keep evolving. #616, #957 and #149 are long-standing drafts and are not prerequisites; a folder PR touching one
of their files says so in its description.

### Consequence for the bug fixes

- B1 (`StylesheetCodec`) and B5 (`TextShape`) touch no waiting file: they can start at once.
- B3 (`EventsMixin`) and B4 (`ConnectionsMixin`) wait for #1231.
- B2 (`CellsMixin`) waits for #1134 and #1231.

Their **issues** are created at once in every case.

Decided: B2, B3 and B4 wait, no exception for their small size. They land in the phase 6 catch-up.

## Sequence

| Phase | Content | Can start |
|---|---|---|
| 0 | draft PR of this branch (#1355): task files, never merged, tracks the programme | done |
| 1 | umbrella issue, 5 bug issues | now |
| 2 | fix B1, fix B5 | after phase 1 |
| 3 | folder PRs on folders free of waiting files: `serialization` (after B1), `view/style`, `view/canvas`, `view/geometry` + `view/image` + `view/shape`, `util` + `i18n` + `Client.ts`, `view/layout`, `view/cell` | after tasks 1 and 3 |
| 4 | characterization test PRs: `view/handler`, `view/plugin`, `view/other`, `view/animate`, `editor`, `gui` | now, in parallel |
| 5 | folder PRs of the phase 4 folders, minus their waiting files | after their test PR |
| 6 | fixes B2, B3, B4; catch-up folder PRs: `view` root files, `view/mixin`, `view/event`, `view/undoable-change`, and every file skipped earlier | after #1231 and the extraction PRs |
| 7 | stories of `packages/html` | after phase 3 |
| 8 | `eqeqeq` and `logical-assignment-operators` global, decision on the type-aware rules, final counts | last |

Within phase 3, order by the value of the protection gained: `view/layout` (275 checks, 62 % of branches covered) and
`serialization` first.

## Tooling (on this branch, task folder)

### `.claude/tasks/02-explore/codemod/` (new)

- Write a codemod with the TypeScript compiler API (`typescript` is already a dev dependency, no new dependency): it
  loads `packages/core/tsconfig.json`, finds every `BinaryExpression` comparing an operand with the `null` literal
  through `==` or `!=`, and asks the type checker for the type of the other operand.
- Classify each site with the rule of `coding-practices.md`: a type whose non-nullish part holds only objects, arrays,
  functions or class instances becomes truthiness (`x`, `!x`); a type containing `number`, `string`, `boolean`,
  `bigint`, `any`, `unknown` or a type parameter becomes `isNullish(x)` / `!isNullish(x)`, with the import of
  `internal/utils.js` added at the right relative depth.
- Leave untouched, and report, the sites it cannot classify safely: operands with side effects (calls whose result
  is not stored), comparisons inside expressions where operator precedence would change, and the strict comparisons
  of `explore.md` section 4 that must stay.
- Options: a list of files or folders, an exclusion list (the waiting files), a dry-run mode printing the planned
  change per site with its type.
- Run Prettier on the changed files afterwards rather than formatting in the codemod.
- Decided: the codemod is a one-off tool, kept in the task folder like the scan config, never in `scripts/`. This
  branch is never merged (see Phase 0), so the codemod and the scan stay on it, run from its worktree until the last
  folder PR. A folder
  PR is a branch of its own from `main`, so run the codemod from this worktree with the target worktree as argument.

### `.claude/tasks/02-explore/nullish-scan.eslint.config.mjs`

- Add `packages/core/tsconfig.test.json` to the project service (for instance with `allowDefaultProject` or by
  listing the test project), so the 107 test files are analysed too.
- It is the **safety net of every folder PR**: run `strict-boolean-expressions` on the folder before and after, and
  compare with `scan-delta.py`. A site wrongly turned into truthiness on a falsy-capable type shows up as a new
  finding on a number, string, nullable boolean or `any`. The `conditionErrorObject` findings ("object is always
  truthy") grow by design: they come from `x != null` on operands the types declare non-nullable, about a third of the
  sites of `view/layout` (93 of 273), and were just as always true before.

### `.claude/tasks/02-explore/count-null-checks.sh`

- No change. Run it on the folder before and after each PR; the numbers go in the PR description.

## File Changes

### Where the rule update lands

Decided: the rule update (commit `e5ed7cd61`) goes in the **first PR that applies it**, the first one introducing
`isNullish` checks under the new rule (a bug fix or a folder PR), so the rule reaches `main` with the code that
follows it. It landed with #1349, and this branch dropped the commit.

### Signature of `isNullish`: kept, no positive guard

Question (2026-12-02): should `isNullish` return a `NonNullable` type, like
[`isPresent` of ts-extras](https://github.com/sindresorhus/ts-extras/blob/main/source/is-present.ts)
(`<T>(value: T): value is NonNullable<T>`)?

Measured with TypeScript 6.0.3, strict: `!isNullish(x)` narrows exactly like `isPresent(x)` for unions
(`string | number | null | undefined`), `T | null`, `unknown`, `any` and `boolean | undefined`. Since TypeScript 5.5,
`.filter((x) => !isNullish(x))` also infers the narrowed element type without a cast. The one difference is a value
typed by a **bare type parameter** `T`: `!isNullish(t)` leaves `T`, `isPresent(t)` gives `NonNullable<T>`.

No generic signature of `isNullish` closes that gap, since TypeScript does not narrow a bare `T` to `NonNullable<T>`
in the false branch of a type guard:

| Signature | Bare `T` narrowed by `!isNullish(t)` | Other cases |
|---|---|---|
| `(v: unknown): v is null \| undefined` (current) | no | all as `isPresent` |
| `<T>(v: T): v is Extract<T, null \| undefined>` | no | `unknown` and `boolean \| undefined` worse |
| `<T>(v: T \| null \| undefined): v is null \| undefined` | no | all as `isPresent` |
| `<T>(v: T): v is T & (null \| undefined)` | no | `boolean \| undefined` worse |
| `<T>(v: T): v is Exclude<T, NonNullable<T>>` | no | `unknown` worse |
| same as the third one, as an overload | no | all as `isPresent` |

Only a positive guard (`isPresent`) or `t !== null && t !== undefined` narrows a bare `T`.

Decided: keep `isNullish` as it is, and add no positive guard. The codemod dry run on `packages/core/src` plans 1264
sites and none has an operand typed by a bare type parameter, so the gap costs nothing. A positive helper would bring
back the duplication #732 removed (`isNotNullish`, replaced by `!isNullish`). If a bare `T` site shows up, write
`t !== null && t !== undefined` there, with a comment saying why. The existing `isNullish` calls of `main` were not
checked for bare `T` operands.

### Phase 0: this branch

#### `.claude/rules/architecture/coding-practices.md`
- Done (commit `e5ed7cd61`): `any` / `unknown`, styles documented `@default true`, `||` defaults, places where `null`
  and `undefined` stay distinct, linters.
- Landed with #1349. No line about the codemod: it lives on this branch only, which never reaches `main`.

#### `.claude/tasks/`
- Decided (2026-12-01): the PR of this branch, #1355, is a draft that is never merged. It keeps the analysis, the
  plan and the tooling readable for the reviewers of every PR of the programme, and tracks those PRs in its
  description: tick each PR there when it lands. No removal commit, since nothing reaches `main`.

### Phase 1: issues

All drafted in files at the repository root, never committed, passed to `gh` with `--body-file`, deleted once
created. Write access is confirmed (`permissions.push` is `true`), so: Issue Type only, no label, no `[BUG]` /
`[CHORE]` prefix, milestone `0.26.0` for all of them (decided).

#### `ISSUE_UMBRELLA.md` (scratch)
- Template: technical request (`.github/ISSUE_TEMPLATE/03-technical-request.md`), its sections in order.
- Content: the modernisation goal (nullish checks in conditions, `?.` / `??`, and the earlier `for...of` and default
  parameter work), the inventory table per package, the folder split and the waiting PRs, the success criteria
  (counts to zero, bundle size not growing, `eqeqeq` everywhere), the link to the coding rule.
- Issue Type `Epic`. Milestone: `0.26.0` (decided), moved to the next milestone at release time if the work is not
  finished.
- Title in plain English stating the outcome, no prefix.

#### `ISSUE_B1.md` to `ISSUE_B5.md` (scratch)
- Template: bug report (`.github/ISSUE_TEMPLATE/01-bug-report.md`), its sections in order: description, reproduction,
  expected behaviour, and the remaining ones of the template.
- Each opens by saying the bug was found by a **systematic analysis** of the nullish and falsy checks of the code base,
  not by a user report.
- Body: the faulty code with a permalink pinned to `4fb54383a24f4235139bf9a114565d025aa6d3d2`, the mxGraph line
  (permalink to `jgraph/mxgraph` at `ff141aab158417bd866e2dfebd06c61d40773cd2`), the draw.io line when checked, the
  effect, a minimal reproduction (code in text), the expected behaviour.
- The history (origin commit, PR and release, related fixes of the same class from `falsy-fixes-history.md`) goes in a
  collapsible `<details>` block; for B2, the comparison table and the investigations of `explore.md` go there too.
- B2, B3, B4 state that the fix changes the behaviour for applications relying on the current one.
- B5 links issue #1341 and says the fix must keep exporting the 0x0 overlays it is about.
- Issue Type `Bug`. Milestone: `0.26.0` (decided).
- After creation: add each as a sub-issue of the umbrella issue (`gh api` on the sub-issues endpoint of the umbrella).
- Show the exact title of each issue, read back with `python3` and printed with `repr()`, and wait for validation
  before each `gh issue create`.

### Phase 2 and 6: bug fixes, one PR each

#### B1: `packages/core/src/serialization/codec/StylesheetCodec.ts`
- Line 178: keep an entry whose decoded value is `0` or `''`, the mxGraph test being `value != null`. `value` is a
  string, a number or the result of `doEval`, so the check is `isNullish`.
- Before: diff the branch `fix/xml-boolean-deserialization` on this file and on its test, and say in the PR whether
  it overlaps.
- Test first: `packages/core/__tests__/serialization/codec/StylesheetCodec.test.ts`, a stylesheet entry with
  `value="0"` decodes to `0` (and stays absent when the attribute is missing). Follow the existing cases of that file.
- No CHANGELOG entry: a plain fix.

#### B5: `packages/core/src/view/shape/node/TextShape.ts`
- Line 532: `ow` and `oh` are measured sizes; keep a 0x0 box as mxGraph does (`!isNullish` on both).
- Before: read issue #1341 and the comment posted there, and check that the 0x0 overlays of the export tests still
  pass. If the fix conflicts with what #1341 needs, stop and discuss in the issue.
- Test first: a `TextShape` whose measured label is 0x0 gets a 0x0 `boundingBox` instead of keeping the previous one,
  in a new `packages/core/__tests__/view/shape/node/TextShape.test.ts` (follow `SwimlaneShape.test.ts` in the same
  folder).
- No CHANGELOG entry unless the export output changes visibly.

#### B4: `packages/core/src/view/mixin/ConnectionsMixin.ts`
- Line 226: read `anchorPointDirection` with its documented default `true`, as the rule now shows.
- Test first: `packages/core/__tests__/view/mixin/ConnectionsMixin.test.ts`, a vertex with `direction: 'north'` (and
  west, south) and no `anchorPointDirection`: `getConnectionPoint` of a fixed constraint is rotated; with
  `anchorPointDirection: false` it is not.
- CHANGELOG: behaviour change from a fix, for diagrams using `direction` with fixed connection points.

#### B3: `packages/core/src/view/mixin/EventsMixin.ts`
- Line 406: read `pointerEvents` with its documented default `true`.
- Test first: a test of the `getCellAt` filter used on mouse move without a native hit, for a vertex with
  `fillColor: 'none'` and no `pointerEvents`: it is found; with `pointerEvents: false` it is not. New
  `packages/core/__tests__/view/mixin/EventsMixin.test.ts` if no existing file fits.
- Consider: check the other readers of `pointerEvents` (`grep` in `view/`) for the same lost default, and list them in
  the PR.
- CHANGELOG: behaviour change from a fix.

#### B2: `packages/core/src/view/mixin/CellsMixin.ts`
- First, the investigations of `explore.md` "Decision on B2": reproduce the cases (absolute child without the style,
  `aspect: 'fixed'`, relative geometry, style `true` and `false`), and grep the other readers of `resizeWidth` /
  `resizeHeight`.
- Lines 1175-1185 of `scaleCell`: tell unset apart from `false` so unset keeps the result of `geo.scale`.
- Test first: `packages/core/__tests__/view/mixin/CellsMixin.test.ts`, a parent resized with `recursiveResize` and an
  absolute child without the style is resized proportionally; one case per row of the table.
- `packages/core/src/types.ts` lines 695-707: rewrite the JSDoc of `resizeWidth` and `resizeHeight` with the three
  states, remove `@default false`.
- CHANGELOG: behaviour change from a fix, for applications enabling `recursiveResize`.

### Phase 4: characterization test PRs

One PR per folder, tests only, under `packages/core/__tests__/view/handler/`, `view/plugin/`, `view/other/`,
`view/animate/`, `editor/`, `gui/`.

- Target: the functions whose checks the folder PR will **not** turn into `isNullish` mechanically, that is the sites
  the codemod reports as unclassifiable or classifies as truthiness on a union, and the methods the scan flags with
  `strict-boolean-expressions` on `any`. Run the codemod in dry-run mode on the folder to list them.
- Do not aim at a coverage figure: aim at pinning the current behaviour of those sites, including on `0`, `''` and
  `false` inputs where the type allows them.
- Skip the waiting files listed above; their tests come with the phase 6 catch-up.
- Follow `.claude/rules/testing/conventions.md` and the existing tests of each folder (`createGraphWithoutContainer`
  helpers of `__tests__/utils.ts`, object form of `insertVertex` / `insertEdge`).

### Phases 3, 5, 6, 7: folder PRs

Every folder PR follows the same procedure, so it is described once.

#### Files of the folder (excluding the waiting files)
1. Count before (`count-null-checks.sh`), scan before (`nullish-scan.eslint.config.mjs` on the folder, keep the JSON).
2. Coverage before (decided): run the core tests with coverage, and cross the uncovered lines of the folder with the
   sites of the codemod dry run. Every uncovered site that is not a mechanical rewrite gets a characterization test
   first, in the same PR, in a test commit that passes before and after the rewrite: the `isNullish` sites, the `!!x`
   sites, and every hand edit (an always true or false term removed, a site the codemod reported). The truthiness
   rewrites on object types are equivalent by construction and need none. A characterization test must use the
   falsy value the type allows (0, '', false, a coordinate at 0, a value that is neither the first nor the last one
   of a min or max loop), otherwise it passes whatever the check. Verify it by mutation: replace each `isNullish`
   site by a truthiness check, restore the file from a copy (never with `git checkout`, which drops uncommitted
   work), and check a test fails. Learned on `view/layout`, where the first tests caught none of these mutations.
3b. The codemod trusts the declared types: a wrong one (`maxRankHeight: Cell[]` holding heights) gives truthiness on
   a number. Read each truthiness site whose operand is an indexed access or comes from a loosely typed container.
3. Run the codemod on the folder, review its report, handle the unclassified sites by hand with the rule. A site whose
   right fix changes the behaviour leaves the folder PR: its own PR, a failing test first, a CHANGELOG decision. A
   suspicious check (always true, dead branch) is compared with mxGraph 4.2.2 and the current draw.io first.
4. Strict comparisons (`=== null`, `!== undefined`...): convert those of `explore.md` section 4 that do not need to
   stay strict; keep the others with a comment saying why.
5. `?.` / `??`: apply `prefer-optional-chain` by hand: run it through the scan config to list the sites, but its
   `--fix` changes nothing there, since the rule only offers suggestions on them (seen on `view/layout`). Apply also
   the `prefer-nullish-coalescing` ternaries (`x != null ? x : d`) and assignments (`if (x == null) x = d`).
   Then run `eslint --fix` on the folder once its config object enables `logical-assignment-operators` (see
   `eslint.config.mjs` below): it turns `x = x ?? d`, `x = x || d`, `if (x == null) x = d` and `if (!x) x = d` into
   `??=` and `||=`, with the same semantics (decided, `??=` preferred to `x = !!x` for a boolean default). Elsewhere,
   an `x ?? false` expression becomes
   `!!x` when `x` is typed `boolean` (nullable or not): both give the same boolean. Keep `?? false` when `x` can hold
   another value (number, string, object, `any`): `??` returns that value unchanged where `!!` would turn it into a
   boolean. Found on `view/layout` after the PR was opened (`HierarchicalLayout.getEdgesBetween`,
   `GraphLayout.traverse`).
   **Never** the `||` defaults (`preferNullishOverOr`): each is a behaviour change, listed in the PR description for a
   later decision. Then remove the `isNullish` imports these rewrites left unused: the lint of the repository does not
   report them (`no-unused-vars` is off), the code analysis of the pull request does (found on `view/layout`).
6. Other `==` / `!=` the folder still has against non-null values: turn into `===` / `!==` when both sides have the
   same type, otherwise keep and disable `eqeqeq` on the line with a reason.
7. Scan after: `scan-delta.py` reports no new `strict-boolean-expressions` finding on a falsy-capable type, and the
   `conditionErrorOther` it lists are looked at. Count after: zero loose null comparisons in the folder, except the
   sites the codemod reported, handled by hand.
8. Run the core tests, `npm run test-check -w packages/core`, `npm run lint`, `npm run build -w packages/core`
   through the `build-runner` agent.

#### `eslint.config.mjs`
- Add, or extend, one config object enabling `eqeqeq` (`'error'`, `'always'`) and `logical-assignment-operators`
  (`'error'`, `'always'`, `{ enforceForIfStatements: true }`) with `files` listing the folders already migrated. Each
  folder PR appends its folder. Place it after the main rules object (around line 103). The second rule needs no type
  information (no lint time cost); it is not described in the Claude coding rule, ESLint reports it (decided: no
  ESLint configuration duplicated in the Claude rules). 108 sites on `main` before `view/layout`: 50 `??=`, 49 `||=`,
  9 `&&=`, 41 of them in `view/mixin`.

#### PR description
- Before / after counts, scan delta, the `||` defaults left for later, the waiting files skipped, and
  `Part of #<umbrella>`.
- Always the bundle size table from the `pr-bundle-size` skill once the CI ran (decided), followed by an explanation
  of each difference, or of its absence: whether the examples bundle the changed code, all of it or only part of it
  (for instance `ts-example-without-defaults` leaves out most built-ins), and which example is expected to move. Check
  which examples import the changed modules rather than guessing; the `bundle-impact-analyst` agent answers it when a
  difference is unexpected.

#### Phase 7: `packages/html/stories`
- TypeScript stories: the codemod needs their tsconfig (`packages/html/tsconfig.json`); same procedure.
- JavaScript stories: no type information, so by hand: truthiness for DOM nodes, cells, states and handlers,
  `== null` kept nowhere; when the type is unclear, a `!= null` becomes an explicit comparison rather than a guess.
- The stories do not import `isNullish` (internal to core): use truthiness or `??`, or an explicit
  `=== null || === undefined` where a number can be 0.
- Check with the `storybook-check` skill.

### Phase 8: closing

#### `eslint.config.mjs`
- Replace the per-folder `eqeqeq` and `logical-assignment-operators` object with a global one for `packages/**`.
- Decide on `@typescript-eslint/strict-boolean-expressions`, `prefer-optional-chain` and `prefer-nullish-coalescing`
  together: all three need type-aware linting, which the repository lint does not run today, so measure its lint time
  once and decide for the three. Write the decision in the rule.
- `prefer-nullish-coalescing` also flags the `x || d` defaults, which are never converted mechanically (each one
  changes the behaviour for `0`, `''` and `false`). Enable it with that check off, or not at all, and in both cases put
  a comment in `eslint.config.mjs` saying why, so nobody turns it on or "fixes" the defaults without that decision.

#### `.claude/rules/architecture/coding-practices.md`
- Replace "No linter enforces this yet" with what is now enforced.

## Testing Strategy

- **Bug fixes**: a failing test committed before the fix (commit after green and before any refactor, per the TDD
  habit of the project), in the existing test file of the class when one exists:
  `__tests__/serialization/codec/StylesheetCodec.test.ts`, `__tests__/view/mixin/CellsMixin.test.ts`,
  `__tests__/view/mixin/ConnectionsMixin.test.ts`; new files for `EventsMixin` and `TextShape`.
- **Mechanical folder PRs**: characterization tests for the uncovered sites that are not mechanical (step 2 of the
  procedure), none for the truthiness rewrites on object types; the safety net is the scan delta (no new
  `strict-boolean-expressions` finding on a falsy-capable type, `scan-delta.py`) plus the existing suite. The `isNullish` replacement is equivalent to `!= null`
  by construction (`isNullish` is `v == undefined`, `packages/core/src/internal/utils.ts:45`).
- **Poorly covered folders**: characterization tests merged first (phase 4).
- **Stories**: `storybook-check` skill on each stories PR.
- Every PR: full core suite, `test-check`, lint, build, through the `build-runner` agent.

## Documentation

- `packages/core/src/types.ts`: JSDoc of `resizeWidth` / `resizeHeight` (B2). Check the JSDoc of `pointerEvents` and
  `anchorPointDirection` still matches after B3 and B4 (it documents `@default true`, which the fix makes true).
- `CHANGELOG.md`: entries for B2, B3, B4 only (behaviour changes users may have to adapt to), none for the mechanical
  PRs nor for B1 and B5.
- `.claude/rules/architecture/coding-practices.md`: phase 0 (done) and phase 8.
- `falsy-fixes-history.md` stays in the task folder (decided in the prompt); its content reaches the issues through the
  `<details>` blocks.

## Rollout Considerations

- **Behaviour changes**: B2, B3, B4, each documented in its issue, PR and CHANGELOG entry. Everything else is
  behaviour preserving.
- **No breaking change in the API**: no signature changes. If a codemod site would need one (a parameter type to
  widen), leave it out of the PR and note it in the umbrella issue.
- **Bundle size**: expected to decrease slightly with each folder PR; a PR whose bundles grow is investigated with the
  `bundle-impact-analyst` agent before merge. Example budgets only need an update when a build fails. Measure it on the
  folder PRs only (decided): the bug fix PRs change a line or two, their size impact is negligible at most.
- **Rebase cost**: kept low by the waiting rule; re-list the files of the waiting PRs before each folder.
- **Progress metric**: the umbrella issue keeps the per-folder table of `explore.md` section 2 up to date with the
  counts after each merged PR.

## Open points for the coding phase

None left: the codemod hosting, the milestone and the waiting of B2, B3 and B4 are decided above.
