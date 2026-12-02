# Task: Catch-up PR: files skipped in the earlier folder PRs

## Problem
The folder PRs of tasks 9 to 27 skipped the files of the waiting PRs, so loose null checks remain in folders already marked done.

## Proposed Solution
One PR (or one per group of folders if large) processing every skipped file with the same procedure. Follow the folder PR procedure of `../plan.md` ("Phases 3, 5, 6, 7: folder PRs"): counts and scan before, codemod, strict comparisons, `?.` / `??` (never the `||` defaults), other `==`, scan and counts after, `eqeqeq` enabled for the folder in `eslint.config.mjs`.

## Dependencies
- Task 1: scan covers the tests.
- Task 3: codemod rewrite mode.
- External: #1231 and the extraction PRs #1132, #1134, #1135, #1136 merged or closed.
- Task 9: `eqeqeq` config object exists.
- Tasks 9 to 27: the folder PRs that skipped them.

## Context
- The skipped files are listed in the description of each folder PR.
- Their characterization tests, skipped in tasks 16 to 21, come with this PR when the folder is poorly covered.

## Success Criteria
- `count-null-checks.sh` gives zero loose null comparisons in all of `packages/core/src`.
- Every uncovered site that is not a mechanical rewrite (`isNullish`, `!!x`, hand edits) has a characterization test, committed before the rewrite and passing before and after it (step 2 of the procedure).
- No new `strict-boolean-expressions` finding on a falsy-capable type (`../scan-delta.py`); suite, `test-check`, lint, build pass; bundle sizes not growing, table and explanation in the PR description as for the folder PRs.
