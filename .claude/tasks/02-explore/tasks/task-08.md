# Task: Fix B5: give a 0x0 label a 0x0 bounding box

## Problem
`TextShape` updates its bounding box only `if (ow && oh)`, so a label measured 0x0 keeps a stale box. mxGraph tested `!= null` on both.

## Proposed Solution
Update the bounding box for every measured size, 0 included. Failing test first.

## Dependencies
- Task 5: the B5 issue.

## Context
- Key file: `packages/core/src/view/shape/node/TextShape.ts:532`.
- New test file `packages/core/__tests__/view/shape/node/TextShape.test.ts`, following `SwimlaneShape.test.ts`.
- Constraint from issue #1341: exporting 0x0 TextShape overlays (bpmn-visualization badges) must keep working. Read the issue and its comment first; stop and discuss there in case of conflict.

## Success Criteria
- A test with a 0x0 measured label fails before the fix and passes after.
- The existing export tests still pass. Core suite, lint, build pass. The PR closes the B5 issue.
