# Task: Add the rewrite mode to the codemod

## Problem
The dry run says what to change; the folder PRs need the change applied, with the `isNullish` import added at the right relative depth.

## Proposed Solution
A write mode applying the planned changes of task 2 and adding or extending the `internal/utils.js` import, Prettier being run afterwards on the changed files rather than inside the codemod.

## Dependencies
- Task 2: classification and dry run.

## Context
- `isNullish`: `packages/core/src/internal/utils.ts:45`.
- Imports always carry the `.js` extension (lint rule).

## Success Criteria
- Run on a scratch copy of `view/layout`: the counts drop to zero for the planned sites, the code compiles, the core tests pass, the scan shows no new `strict-boolean-expressions` finding.
- Running it twice changes nothing the second time.
- The scratch run is discarded, not committed: the real `view/layout` change is task 9.
