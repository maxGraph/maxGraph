# Task: Fix B4: apply the default of anchorPointDirection

## Problem
`anchorPointDirection` is documented `@default true`, but `if (vertex.style.anchorPointDirection)` reads it as `false` when unset, so fixed connection points are not rotated with the `direction` of the vertex. mxGraph used `getValue(..., 1) == 1`.

## Proposed Solution
Read the style with its documented default. Failing test first. Behaviour change for diagrams using `direction` with fixed connection points.

## Dependencies
- Task 5: the B4 issue.
- External: PR #1231 merged or closed (it touches `ConnectionsMixin`).

## Context
- Key file: `packages/core/src/view/mixin/ConnectionsMixin.ts:226`; JSDoc in `packages/core/src/types.ts:99-104`.
- Test: `packages/core/__tests__/view/mixin/ConnectionsMixin.test.ts`.
- Origin: migration commit `648e324cc06254c90694347dc216ac008aa63697`.
- Rule update (commit `e5ed7cd61`, `coding-practices.md`): if it is not on `main` yet, this PR carries it, since it is the first one applying it; the branch of task 6 then drops it.

## Success Criteria
- Tests for `direction` north, west, south: rotated when unset, not rotated with `anchorPointDirection: false`; they fail before the fix.
- CHANGELOG entry (behaviour change from a fix). Core suite, lint, build pass. The PR closes the B4 issue.
