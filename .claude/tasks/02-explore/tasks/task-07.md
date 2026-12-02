# Task: Fix B1: keep stylesheet entries whose value is 0

## Problem
`StylesheetCodec` decodes an entry with `if (value)`, so a value of `0` (or an empty string) is dropped. mxGraph tested `value != null`. Regression from the codec type refactoring of 0.17.0.

## Proposed Solution
Keep every non-nullish decoded value. Failing test first, committed before the fix.

## Dependencies
- Task 5: the B1 issue.

## Context
- Key file: `packages/core/src/serialization/codec/StylesheetCodec.ts:178`.
- Test: `packages/core/__tests__/serialization/codec/StylesheetCodec.test.ts`, follow its existing cases.
- Before: diff the local branch `fix/xml-boolean-deserialization` on these two files and say in the PR whether it overlaps.
- Rule update (commit `e5ed7cd61`, `coding-practices.md`): if it is not on `main` yet, this PR carries it, since it is the first one applying it; the branch of task 6 then drops it.

## Success Criteria
- A test decoding `value="0"` gives `0`, a missing attribute still gives no entry; it fails before the fix.
- Core suite, lint, build pass. No CHANGELOG entry. The PR closes the B1 issue.
