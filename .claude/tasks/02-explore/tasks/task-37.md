# Task: Stories PR: JavaScript stories

## Problem
The JavaScript stories also use loose null comparisons, and have no type information for the codemod.

## Proposed Solution
Rewrite by hand: truthiness for DOM nodes, cells, states and handlers; an explicit comparison where the type is unclear rather than a guess.

## Dependencies
- Task 36: TypeScript stories done (same reviewer context).

## Context
- Known traps of the 2021 conversion of these stories (memory "JS stories conversion bugs").

## Success Criteria
- Zero loose null comparisons in the JavaScript stories, unless kept with a reason.
- `storybook-check` skill PASS in dev and prod modes; lint passes.
