# Task: Open and land the PR of this branch

## Problem
The rule update (commit `e5ed7cd61`) is the reference every later PR applies; it must reach `main`. The task files have to stay readable for the review and must not reach `main`.

## Proposed Solution
Open the PR of `refactor/improve_internal_nullish_management`. When the user says the review is done, keep a local branch at the last commit carrying the task folder (codemod and scan stay usable from it), then add the removal commit and merge.

## Dependencies
- Task 3: the codemod exists, for the optional line in the rule.
- Task 4: the umbrella issue, to link the PR.

## Context
- `.claude/rules/architecture/coding-practices.md`: optionally one line saying the folder PRs are produced by the codemod and checked by the scan, without any task folder path.
- Task files rule: removal commit last, `chore(claude): remove the task files before the merge [skip ci]`.
- Backup branch naming: original name plus a unique index and the operation.

## Success Criteria
- The PR is merged and `main` carries the rule update and no file of `.claude/tasks/02-explore/`.
- A local branch still holds the codemod and the scan config.
- The removal commit was added only after the user said the review was done.
