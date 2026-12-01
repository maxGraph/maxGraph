# Tasks: improve the internal nullish management

## Overview

Replace the mxGraph-era `== null` / `!= null` checks of the repository with truthiness or `isNullish`, use `?.` / `??`
where they fit, fix the five wrong falsy checks found by the exploration, and enforce `eqeqeq`. Programme of small
PRs, see `../plan.md` for the procedure and the decisions, `../explore.md` for the analysis.

Umbrella issue: #1342. Bugs: B1 #1343 `StylesheetCodec`, B2 #1344 `resizeWidth` / `resizeHeight`, B3 #1345
`pointerEvents`, B4 #1346 `anchorPointDirection`, B5 #1347 `TextShape`.

## Task List

- [x] **Task 1**: Make the type-aware scan cover the test files - `task-01.md`
- [x] **Task 2**: Write the codemod classification and its dry-run report - `task-02.md`
- [x] **Task 3**: Add the rewrite mode to the codemod - `task-03.md` (depends on 2)
- [x] **Task 4**: Create the umbrella issue of the modernisation - `task-04.md` - done: #1342
- [x] **Task 5**: Create one issue per bug found (B1 to B5) - `task-05.md` (depends on 4) - done: #1343 to #1347
- [ ] **Task 6**: Open and land the PR of this branch - `task-06.md` (depends on 3, 4)
- [x] **Task 7**: Fix B1: keep stylesheet entries whose value is 0 - `task-07.md` (depends on 5) - PR #1349, carries the rule update
- [x] **Task 8**: Fix B5: give a 0x0 label a 0x0 bounding box - `task-08.md` (depends on 5) - decided: behaviour kept, #1347 closed as not planned, PR #1351 makes it explicit
- [ ] **Task 9**: Folder PR: `view/layout` - `task-09.md` (depends on 1, 3) - PR #1353 opened; follow-up PR to fix the declared type `CompactTreeLayout.maxRankHeight: Cell[]` (holds numbers) once merged
- [ ] **Task 10**: Folder PR: `serialization` - `task-10.md` (depends on 1, 3, 7, 9)
- [ ] **Task 11**: Folder PR: `view/style` - `task-11.md` (depends on 1, 3, 9)
- [ ] **Task 12**: Folder PR: `view/canvas` - `task-12.md` (depends on 1, 3, 9)
- [ ] **Task 13**: Folder PR: `view/geometry`, `view/image`, `view/shape` - `task-13.md` (depends on 1, 3, 8, 9)
- [ ] **Task 14**: Folder PR: `util`, `i18n`, `Client.ts` - `task-14.md` (depends on 1, 3, 9)
- [ ] **Task 15**: Folder PR: `view/cell` - `task-15.md` (depends on 1, 3, 9)
- [ ] **Task 16**: Characterization tests: `view/handler` - `task-16.md` (depends on 1, 2)
- [ ] **Task 17**: Characterization tests: `view/plugin` - `task-17.md` (depends on 1, 2)
- [ ] **Task 18**: Characterization tests: `view/other` - `task-18.md` (depends on 1, 2)
- [ ] **Task 19**: Characterization tests: `view/animate` - `task-19.md` (depends on 1, 2)
- [ ] **Task 20**: Characterization tests: `editor` - `task-20.md` (depends on 1, 2)
- [ ] **Task 21**: Characterization tests: `gui` - `task-21.md` (depends on 1, 2)
- [ ] **Task 22**: Folder PR: `view/handler` - `task-22.md` (depends on 1, 3, 16, 9)
- [ ] **Task 23**: Folder PR: `view/plugin` - `task-23.md` (depends on 1, 3, 17, 9)
- [ ] **Task 24**: Folder PR: `view/other` - `task-24.md` (depends on 1, 3, 18, 9)
- [ ] **Task 25**: Folder PR: `view/animate` - `task-25.md` (depends on 1, 3, 19, 9)
- [ ] **Task 26**: Folder PR: `editor` - `task-26.md` (depends on 1, 3, 20, 9)
- [ ] **Task 27**: Folder PR: `gui` - `task-27.md` (depends on 1, 3, 21, 9)
- [ ] **Task 28**: Fix B4: apply the default of anchorPointDirection - `task-28.md` (depends on 5; waits for open PRs)
- [ ] **Task 29**: Fix B3: apply the default of pointerEvents - `task-29.md` (depends on 5; waits for open PRs)
- [ ] **Task 30**: Investigate the B2 cases before fixing resizeWidth and resizeHeight - `task-30.md` (depends on 5)
- [ ] **Task 31**: Fix B2: keep the scale of children without resizeWidth or resizeHeight - `task-31.md` (depends on 30; waits for open PRs)
- [ ] **Task 32**: Folder PR: `view` root files - `task-32.md` (depends on 1, 3, 9; waits for open PRs)
- [ ] **Task 33**: Folder PR: `view/mixin` - `task-33.md` (depends on 1, 3, 9, 28, 29, 31; waits for open PRs)
- [ ] **Task 34**: Folder PR: `view/event`, `view/undoable-change` - `task-34.md` (depends on 1, 3, 9; waits for open PRs)
- [ ] **Task 35**: Catch-up PR: files skipped in the earlier folder PRs - `task-35.md` (depends on 1, 3, 9 to 27; waits for open PRs)
- [ ] **Task 36**: Stories PR: TypeScript stories - `task-36.md` (depends on 3, 9 to 15)
- [ ] **Task 37**: Stories PR: JavaScript stories - `task-37.md` (depends on 36)
- [ ] **Task 38**: Close the programme: global eqeqeq and the strict-boolean-expressions decision - `task-38.md` (depends on 32 to 37)

## Execution Order

1. **Start now, in parallel**: task 1 (scan), task 2 (codemod dry run), task 4 (umbrella issue), task 30 (B2
   investigation, read-only, once task 5 exists).
2. **Tooling and issues**: task 3 after 2; task 5 after 4; task 6 (PR of this branch) after 3 and 4, merged when the
   user says the review is done.
3. **Bug fixes B1, B5**: tasks 7 and 8 after 5, in parallel.
4. **Characterization tests**: tasks 16 to 21 after 1 and 2, all in parallel, independent of the PR of this branch.
5. **Phase 3 folder PRs**: task 9 (`view/layout`) first after 1 and 3, since it creates the `eqeqeq` config object;
   then tasks 10 to 15 in parallel (10 after 7, 13 after 8).
6. **Phase 5 folder PRs**: tasks 22 to 27, each after its characterization task (16 to 21) and task 9.
7. **Blocked by open PRs** (#1231, and #1132, #1134, #1135, #1136): tasks 28, 29, 31 (B4, B3, B2), then 32, 33 (after
   28, 29, 31), 34, then 35 (after all folder PRs).
8. **Stories**: task 36 after 3 and tasks 9 to 15; task 37 after 36.
9. **Closing**: task 38 last.

**Rule update** (commit `e5ed7cd61`, `coding-practices.md`): it lands with the first PR applying it, a bug fix or a
folder PR, or with task 6 if that one is merged first. The PR taking it cherry-picks the commit, and this branch drops
it. The folder PRs therefore no longer wait for task 6.

Folder PRs touching the same `eslint.config.mjs` object conflict on that line only: rebase the later one.
