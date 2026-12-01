# Task: Folder PR: `view/layout`

## Problem
`packages/core/src/view/layout` still uses the mxGraph-era loose null comparisons. It has the most checks (275) with 62 % of branches covered, so it is the first folder.

## Proposed Solution
Follow the folder PR procedure of `../plan.md` ("Phases 3, 5, 6, 7: folder PRs"): counts and scan before, codemod, strict comparisons, `?.` / `??` (never the `||` defaults), other `==`, scan and counts after, `eqeqeq` enabled for the folder in `eslint.config.mjs`.

## Dependencies
- Task 1: scan covers the tests.
- Task 3: codemod rewrite mode.

## Context
- Skip the waiting files of #1231: `LayoutManager`, `ParallelEdgeLayout`, `SwimlaneManager`.
- This PR creates the `eqeqeq` config object of `eslint.config.mjs`, after the main rules object (around line 103).
- Re-list the files of the waiting PRs (`gh pr view <N> -R maxGraph/maxGraph --json files`) before starting, the drafts keep evolving.
- Rule update (commit `e5ed7cd61`, `coding-practices.md`): if it is not on `main` yet, this PR carries it, since it is the first one applying it; the branch of task 6 then drops it.

- Found by the scratch run of task 3: `CompactTreeLayout` tests `parent.isVertex() != null`, always true since
  `isVertex()` returns a boolean. The codemod keeps the behaviour (`!isNullish(...)`), decide in this PR whether the
  intent was `parent.isVertex()`.

## Success Criteria
- Zero `== null` / `!= null` left in the processed files (`../count-null-checks.sh`), the counts before and after in the PR description.
- No new `strict-boolean-expressions` finding on a falsy-capable type: `../scan-delta.py` on the scans before and after (`../nullish-scan.eslint.config.mjs`); the `conditionErrorOther` it lists are looked at.
- `eqeqeq` enabled for the folder in `eslint.config.mjs`.
- Core tests, `test-check`, lint and core build pass (through the `build-runner` agent).
- Bundle sizes of the examples not growing (`pr-bundle-size` skill on the CI run). The table always goes in the PR description, with an explanation of each difference, or of the absence of one: whether the examples bundle the changed code, all of it or only part of it, and which example is expected to move.
- The `||` defaults met are listed in the PR description, not converted; the PR description says `Part of #<umbrella>`.
- The umbrella issue table is updated with the new counts once merged.
