# Task: Investigate the B2 cases before fixing resizeWidth and resizeHeight

## Problem
In `scaleCell`, an unset `resizeWidth` / `resizeHeight` behaves as `false`, where mxGraph kept the result of `geo.scale`. Aligning with mxGraph is decided, but its effect on the cases met in practice is not measured yet.

## Proposed Solution
Reproduce each case of the "Decision on B2" table and write down the current and the mxGraph behaviour, and list every other reader of the two styles. The result goes in the B2 issue.

## Dependencies
- Task 5: the B2 issue.

## Context
- `packages/core/src/view/mixin/CellsMixin.ts:1175-1185`, `packages/core/src/types.ts:695-708`.
- Cases: absolute child without the style, `aspect: 'fixed'`, relative geometry, style `true`, style `false`; all with `recursiveResize` enabled.
- draw.io still has the three states (`mxGraph.js:6435` at `44dc33fb1ec64c9675b4346e667191a4e0de24de`); read it at `origin/HEAD` after a fetch (`upstream-clones` rule).
- Read-only: can run before #1231 and #1134 are merged.

## Success Criteria
- Each case has its current and expected result written in the B2 issue.
- The other readers of `resizeWidth` / `resizeHeight` are listed with their behaviour.
- Any case contradicting the decision is raised with the user before task 31.
