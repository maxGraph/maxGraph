# Task: Characterization tests: `view/other`

## Problem
`packages/core/src/view/other` has 14.1 % of branches covered. Its folder PR cannot rely on the suite to catch a wrong rewrite of the sites the codemod does not handle mechanically.

## Proposed Solution
A tests-only PR pinning the current behaviour of those sites, including on `0`, `''` and `false` where the type allows them. No coverage target.

## Dependencies
- Task 2: codemod dry run, to list the target sites.
- Task 1: scan covers the tests (for `any` findings).

## Context
- Targets: sites reported as unclassifiable or classified as truthiness on a union, and methods flagged by `strict-boolean-expressions` on `any`.
- Skip the waiting files of #1231: AutoSaveManager, DragSource, Outline, PanningManager.
- Existing tests: `packages/core/__tests__/view/other/`. Follow `.claude/rules/testing/conventions.md`, the helpers of `__tests__/utils.ts`, the object form of `insertVertex` / `insertEdge`.

## Success Criteria
- Every target site of the dry run is exercised by at least one test, or the PR says why not.
- No source change. Core suite, `test-check`, lint pass.
