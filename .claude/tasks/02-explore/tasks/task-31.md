# Task: Fix B2: keep the scale of children without resizeWidth or resizeHeight

## Problem
Unset `resizeWidth` / `resizeHeight` must keep the result of `geo.scale`, as in mxGraph, instead of acting as `false`. The JSDoc documents two states and `@default false`.

## Proposed Solution
Tell unset apart from `false` in `scaleCell`, rewrite the JSDoc with the three states, failing tests first, one per case of task 30. Behaviour change for applications enabling `recursiveResize`.

## Dependencies
- Task 30: investigation done and decision confirmed.
- External: PRs #1134 and #1231 merged or closed (both touch `CellsMixin`).

## Context
- Key files: `packages/core/src/view/mixin/CellsMixin.ts:1175-1185`, `packages/core/src/types.ts:695-708`.
- Test: `packages/core/__tests__/view/mixin/CellsMixin.test.ts`.
- Rule update (commit `e5ed7cd61`, `coding-practices.md`): if it is not on `main` yet, this PR carries it, since it is the first one applying it; the branch of task 6 then drops it.

## Success Criteria
- One test per case of task 30, failing before the fix where the behaviour changes.
- JSDoc with three states, no `@default false`.
- CHANGELOG entry. Core suite, lint, build pass. The PR closes the B2 issue.
