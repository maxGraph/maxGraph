# Task: Close the programme: global eqeqeq and the strict-boolean-expressions decision

## Problem
Once every folder is migrated, the per-folder `eqeqeq` list is redundant, and the rule still says no linter enforces the nullish checks.

## Proposed Solution
Enable `eqeqeq` globally for `packages/**`, decide whether to enforce `@typescript-eslint/strict-boolean-expressions` (type-aware, lint time measured first), update the rule, and record the final counts in the umbrella issue.

## Dependencies
- Tasks 32 to 37: every folder and the stories migrated.

## Context
- `eslint.config.mjs`: the per-folder object created by task 9.
- `.claude/rules/architecture/coding-practices.md`: the "No linter enforces this yet" paragraph.

## Success Criteria
- `npm run lint` passes with `eqeqeq` global.
- The decision on `strict-boolean-expressions` and its lint time are written in the rule and the PR.
- Final counts in the umbrella issue; the umbrella issue is closed with its sub-issues.
