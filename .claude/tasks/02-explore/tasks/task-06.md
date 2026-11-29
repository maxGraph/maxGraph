# Task: Open and land the PR of this branch

## Problem
The rule update (commit `e5ed7cd61`) must reach `main`, with the first PR applying it or with this one if it is merged first. The task files have to stay readable for the review and must not reach `main`.

## Proposed Solution
Open the PR of `refactor/improve_internal_nullish_management`. If another PR already carried the rule update to `main`, drop that commit from this branch first (ask about a backup branch). When the user says the review is done, keep a local branch at the last commit carrying the task folder (codemod and scan stay usable from it), then add the removal commit and merge.

## Dependencies
- Task 3: the codemod exists, for the optional line in the rule.
- Task 4: the umbrella issue, to link the PR.

## Context
- `.claude/rules/architecture/coding-practices.md`: optionally one line saying the folder PRs are produced by the codemod and checked by the scan, without any task folder path.
- Task files rule: removal commit last, `chore(claude): remove the task files before the merge [skip ci]`.
- Backup branch naming: original name plus a unique index and the operation.

## Success Criteria
- The PR is merged; `main` carries the rule update exactly once (from this PR or from the first PR applying it) and no file of `.claude/tasks/02-explore/`.
- A local branch still holds the codemod and the scan config.
- Once the PR exists, the umbrella issue (and the bug issues) link to `explore.md` pinned to the full SHA of a pushed commit of the PR, never to the branch, since the last commit removes the file.
- The removal commit was added only after the user said the review was done.
