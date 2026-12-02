# Task: Write the codemod classification and its dry-run report

## Problem
The 1 276 loose null comparisons of `packages/core/src` (and 171 in the stories) cannot be rewritten by hand safely: the right replacement (truthiness or `isNullish`) depends on the type of the operand, which only the type checker knows.

## Proposed Solution
A one-off codemod in the task folder, using the TypeScript compiler API, that finds every `== null` / `!= null`, classifies each site with the rule of `coding-practices.md`, and prints the planned change per site with its type, without writing anything. Sites it cannot classify safely (side effects, precedence, the strict comparisons that must stay) are reported, not planned.

## Dependencies
- None (can start immediately).

## Context
- Location: `.claude/tasks/02-explore/codemod/` (decided, never `scripts/`).
- `typescript` is already a dev dependency: no new dependency.
- Rule: `.claude/rules/architecture/coding-practices.md`, "Null/Undefined Checks".
- Strict comparisons to keep: `../explore.md` section 4.
- Options from the plan: list of files or folders, exclusion list (the waiting files), target worktree as argument.

## Success Criteria
- The dry run on `packages/core/src/view/layout` lists every site found by `count-null-checks.sh` for that folder, either planned or reported.
- A sample of planned sites of each class (object, number, string, boolean, any, union) is checked by hand and matches the rule.
- Nothing is written to the files in dry-run mode.
