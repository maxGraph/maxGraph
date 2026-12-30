# Task: Close the programme: global eqeqeq and the decision on the type-aware rules

## Problem
Once every folder is migrated, the per-folder `eqeqeq` list is redundant, and the rule still says no linter enforces the nullish checks.

## Proposed Solution
Enable `eqeqeq` and `logical-assignment-operators` globally for `packages/**` (both already enabled folder by folder), update the rule, and record the final counts in the umbrella issue.

Decide together on three typescript-eslint rules, all used today only by the scan config of the task folder:
- `strict-boolean-expressions`;
- [`prefer-optional-chain`](https://typescript-eslint.io/rules/prefer-optional-chain);
- [`prefer-nullish-coalescing`](https://typescript-eslint.io/rules/prefer-nullish-coalescing).

All three need type information (`strictNullChecks` is already on, through `"strict": true`), and the repository lint runs `tsEslint.configs.recommended` without `projectService`. Enforcing any of them makes the whole lint type-aware, so measure that lint time once and decide for the three.

`prefer-nullish-coalescing` also flags the `x || d` defaults (119 counted by the exploration). They are never converted mechanically, since each one changes the behaviour for `0`, `''` and `false`. Suggested: enable the rule with that check off (`ignorePrimitives`, or the option disabling the `||` check, to verify in the docs of the installed version), and turn it on once the defaults are decided one by one. If the rule is not enabled at all, or only partly, put a comment in `eslint.config.mjs` saying why.

## Dependencies
- Tasks 32 to 37: every folder and the stories migrated.

## Context
- `eslint.config.mjs`: the per-folder object created by task 9.
- `.claude/rules/architecture/coding-practices.md`: the "No linter enforces this yet" paragraph.

## Success Criteria
- `npm run lint` passes with `eqeqeq` and `logical-assignment-operators` global.
- The decision on each of the three rules and the type-aware lint time are written in the rule and the PR.
- `eslint.config.mjs` carries a comment explaining why `prefer-nullish-coalescing` is not enabled, or why its `||` check is off.
- Final counts in the umbrella issue; the umbrella issue is closed with its sub-issues.
