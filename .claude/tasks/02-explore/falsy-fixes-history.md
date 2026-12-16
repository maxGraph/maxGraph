# Fixes of wrong falsy or nullish checks since v0.1.0

- **Written with**: Claude Code (Claude Opus 5.5)
- **Scope**: squash merges on `main` from `v0.1.0` to `4fb54383a24f4235139bf9a114565d025aa6d3d2`, behaviour fixes only
- **Method**: commit subjects and bodies searched for null, nullish, falsy, truthy, undefined, zero, `isNullish`, `??`;
  diffs of `packages/core/src` searched for added `isNullish(`, `??`, `== null` and removed `||`, `=== null`,
  `=== undefined`; each candidate diff read. Done by a subagent; the VertexHandler entry was re-checked by hand.
  A fix described with none of these words and touching none of these patterns may be missing.

Release dates are tag dates. Entries marked *borderline* fix a behaviour on unset values without being a pure
truthiness mistake.

## 0.25.2 (2026-11-20)

- PR #1160 fix: restore the default of entryPerimeter and exitPerimeter
- PR #1310 fix: keep the orthogonal route when reconnecting an edge
- PR #1311 fix: store booleans in the edge styles set by GraphLayout

## 0.24.0 (2026-07-08)

- PR #1026 fix(connectionHandler): apply perimeter style to new edges
- PR #1094 fix(ConnectorShape): ignore unset arrows in edge bounding box

## 0.22.0 (2025-12-11)

- PR #968 fix(VertexHandler): fix top-left resize handle behavior

## 0.19.0 (2025-04-30)

- PR #788 fix: correctly convert "arc" attributes to boolean in StencilShape

## 0.15.0 (2025-01-29)

- PR #592 fix: correct rotation handle positioning during vertex rotation (*borderline*)

## 0.14.0 (2024-11-27)

- PR #570 fix: correctly use the default value of `CellStateStyle.editable`

## 0.10.2 (2024-05-24)

- PR #409 fix: correctly resolve 'none' values of CellStyle properties (*borderline*)

## 0.10.0 (2024-04-19)

- PR #364 fix: add null check to connection validation message
- PR #385 fix: correctly manage default `style.foldable` value
- PR #383 fix: correctly compute the style when setting undefined/none (*borderline*)

## 0.9.0 (2024-04-08)

- PR #377 fix: correctly set the flag value in `setStyleFlag` (*borderline*)

## Details

| Release | PR | Commit | File | What was wrong |
|---|---|---|---|---|
| 0.25.2 | #1160 | `024bda443406250f597b643ccd1e2ae703024573` | `view/mixin/ConnectionsMixin.ts` | `entryPerimeter`/`exitPerimeter` read with `\|\| false`, so unset gave `false` instead of the documented `true` |
| 0.25.2 | #1310 | `e90e1f0d95f68bc93dfd9f20a023b384959cdb2a` | `view/mixin/ConnectionsMixin.ts`, `util/styleUtils.ts` | `x !== undefined` let a `null` x/y build `Point(null, null)`; `setCellStyles` stored `null` instead of removing the key |
| 0.25.2 | #1311 | `722cd455830ab5cf1dc45ff9793ef57212cdd25e` | `view/layout/GraphLayout.ts` | `'0'` stored in boolean styles is truthy, so `false` behaved as `true` |
| 0.24.0 | #1026 | `e34e5663e1b219a1f2cfb9911a35e25932bc896c` | `view/mixin/ConnectionsMixin.ts` | `'0'` (truthy) and `null` written to `exitPerimeter`/`entryPerimeter`, both read the opposite way |
| 0.24.0 | #1094 | `b4ebeb4fb0b3a0550b7ce51037f68caee905e420` | `view/shape/edge/ConnectorShape.ts` | `style.startArrow !== NONE` true for `undefined`, unset arrows enlarged the bounding box |
| 0.22.0 | #968 | `0b9d1ddcb3606b3867e9165fd007a108fa058d7a` | `view/handler/VertexHandler.ts` | `if (handle)` treated the top-left handle, index 0, as absent: move instead of resize |
| 0.19.0 | #788 | `447862ee586ccb25c111e1df2cbde6d752af135e` | `view/geometry/stencil/StencilShape.ts` | `Boolean('0')` is `true`, arc flags always set |
| 0.15.0 | #592 | `1c11620f35bf38de1800ee5ee1d05431a3f22f94` | `view/handler/VertexHandler.ts` | `currentAlpha` initialised to 100 where mxGraph used `null` |
| 0.14.0 | #570 | `5d4137d157052b092c449b26cf7af56d34d37c6b` | `view/mixins/EditingMixin.ts` | `style.editable \|\| false`, unset meant not editable instead of editable |
| 0.10.2 | #409 | `1a62df5e6888255cae24fd6a9e45aa0a12e28e47` | style computation | `'none'` treated like `undefined` |
| 0.10.0 | #364 | `12d3447e0436985599293b87e7e71b431cb4eb96` | `view/handler/ConnectionHandler.ts`, `view/other/Multiplicity.ts` | `error && error.length === 0` never matched the empty string returned for an invalid target |
| 0.10.0 | #385 | `fe00eccf4d0a7252994f3cef53caccff20dfa9dc` | `view/mixins/FoldingMixin.ts` | `style.foldable \|\| false`, unset meant not foldable |
| 0.10.0 | #383 | `96055892a634b702d78f1c21fdaa12fc6177640b` | style computation | an explicit `undefined` in a cell style overrode the default style |
| 0.9.0 | #377 | `0476c728405d7ab82a91363a38beb06996fa1b6d` | `util/styleUtils.ts` | `setStyleFlag` stored 0 for an undefined value with `value=true` |

## Open, found during this exploration

| Introduced by | Commit | File | What is wrong |
|---|---|---|---|
| PR #723 (0.17.0) refactor: simplify type management in Codecs | `1253ea9eb0014be5e5d145400197797c476103af` | `serialization/codec/StylesheetCodec.ts:178` | `value != null` became `if (value)`: a stylesheet entry whose value is `0` is dropped on decode |
