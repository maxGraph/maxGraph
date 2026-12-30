# Task: Create one issue per bug found (B1 to B5)

## Problem
The exploration found five wrong falsy checks. They must be tracked and fixed on their own, with the analysis that found them, before the mechanical work buries them.

## Proposed Solution
Five Bug issues, each drafted in `ISSUE_B<n>.md`, saying the bug was found by a systematic analysis of the nullish and falsy checks, with the history in a collapsible `<details>` block, then added as sub-issues of the umbrella.

## Dependencies
- Task 4: the umbrella issue, to link the sub-issues.

## Context
- Bugs: `../explore.md` section 3 (B1 `StylesheetCodec.ts:178`, B2 `CellsMixin.ts:1175-1185`, B3 `EventsMixin.ts:406`, B4 `ConnectionsMixin.ts:226`, B5 `TextShape.ts:532`).
- History: `../falsy-fixes-history.md`; for B2 also the comparison table and the investigations of `../explore.md` "Decision on B2".
- Template: `.github/ISSUE_TEMPLATE/01-bug-report.md`. Issue Type `Bug`, milestone `0.26.0`, no label.
- Permalinks: maxGraph at `4fb54383a24f4235139bf9a114565d025aa6d3d2`, mxGraph at `ff141aab158417bd866e2dfebd06c61d40773cd2`.
- B2, B3, B4 say the fix changes the behaviour; B5 links #1341 and the 0x0 overlays constraint.

## Success Criteria
- Each draft is reviewed, each exact title validated with `repr()` before its `gh issue create`.
- The five issues exist, typed Bug, in milestone 0.26.0, listed as sub-issues of the umbrella.
- The draft files are deleted.
