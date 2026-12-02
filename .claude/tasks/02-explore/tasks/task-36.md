# Task: Stories PR: TypeScript stories

## Problem
The TypeScript stories of `packages/html/stories` still use loose null comparisons, and are read as examples by users.

## Proposed Solution
Same procedure as the folder PRs, with the codemod pointed at the stories tsconfig. Stories cannot import `isNullish`: use truthiness, `??`, or an explicit comparison where a number can be 0.

## Dependencies
- Task 3: codemod.
- Tasks 9 to 15: phase 3 folder PRs merged.

## Context
- tsconfig: `packages/html/tsconfig.json`.
- `isNullish` is internal to core, not exported.

## Success Criteria
- Zero loose null comparisons in the TypeScript stories.
- `storybook-check` skill PASS in dev and prod modes; lint and Storybook build pass.
