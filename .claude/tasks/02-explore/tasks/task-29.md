# Task: Fix B3: apply the default of pointerEvents

## Problem
`pointerEvents` is documented `@default true`, but `state.style.pointerEvents ||` in `EventsMixin` reads it as `false` when unset: a vertex with no fill is not found on mouse move without a native hit. mxGraph used `getValue(..., '1') == '1'`.

## Proposed Solution
Read the style with its documented default, and check the other readers of `pointerEvents` for the same lost default. Failing test first.

## Dependencies
- Task 5: the B3 issue.
- External: PR #1231 merged or closed (it touches `EventsMixin` near this line).

## Context
- Key file: `packages/core/src/view/mixin/EventsMixin.ts:406`; JSDoc in `packages/core/src/types.ts:667-672`.
- Test: a new `packages/core/__tests__/view/mixin/EventsMixin.test.ts` if no existing file fits.
- Origin: migration commit `61648e43ce2c9df3e847e89ea86d72ae0ed83e26`.
- Rule update (commit `e5ed7cd61`, `coding-practices.md`): if it is not on `main` yet, this PR carries it, since it is the first one applying it; the branch of task 6 then drops it.

## Success Criteria
- A vertex with `fillColor: 'none'` and no `pointerEvents` is found, with `pointerEvents: false` it is not; the test fails before the fix.
- The other readers of `pointerEvents` are listed in the PR, fixed or explained.
- CHANGELOG entry. Core suite, lint, build pass. The PR closes the B3 issue.
