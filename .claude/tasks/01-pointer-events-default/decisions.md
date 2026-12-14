# Decisions taken without the user

Task: fix of issue 1345, `pointerEvents` unset read as `false` in `EventsMixin.updateMouseEvent`.

## 1. Scope of the fix

- **Question**: the issue asks to read `pointerEvents` with its default `true`. But the callback is an `ignoreFn` of
  `getCellAt` (returning `true` skips the cell), and two other migration bugs make it return `true` for every cell with
  a shape: `state.shape.paintBackground` is compared with `graph.paintBackground` (always `null`) instead of
  `RectangleShape.prototype.paintBackground`, and a missing fill is not treated as "no fill". Fixing only the default
  changes nothing observable. Fix only the default, restore the whole mxGraph filter, or stop and re-scope the issue?
- **Options**: (A) restore the whole mxGraph 4.2.2 filter, also identical in current draw.io; (B) only the default,
  with a characterization test and no red; (C) stop.
- **Choice**: A, **decided by the user** (answer of 2026-12-14), after a first autonomous choice of A when the
  coordinator had stopped without answering. A is the only option that makes the fallback do what it is there for (find a transparent rectangle with
  `pointerEvents: false` while the mouse is down), and it keeps the unset and `true` cases unchanged.
- **Undo**: revert the fix commit and keep only the `?? true` part.

## 2. `AbstractGraph.paintBackground`

- **Question**: the field is no longer read by the filter, and nothing else in the core reads it. Deprecate it, remove
  it, or leave it?
- **Options**: leave it; mark it `@deprecated`; remove it (breaking change).
- **Choice**: leave it untouched, no `@deprecated`, **decided by the user** (answer of 2026-12-14). It is public, and its purpose is unclear (mxGraph has no such field on mxGraph), so
  deciding its fate belongs to a separate change.
- **Undo**: nothing to undo.

## 3. No comment on the issue

- **Question**: the analysis of the issue is inverted (an unset `pointerEvents` is skipped by this fallback in mxGraph
  too, since native hit detection finds the cell). Post a correcting comment on the issue?
- **Options**: comment on the issue; explain it in the pull request description only.
- **Choice**: post a comment on the issue correcting its analysis, **decided by the user** (answer of
  2026-12-14), which reverses my first choice of explaining it only in the pull request description.
- **Undo**: delete the comment on the issue.

## 4. No CHANGELOG entry

- **Question**: the fix changes a behaviour, should it get a CHANGELOG entry?
- **Options**: an entry under the behaviour changes; no entry.
- **Choice**: no entry. The fallback found no cell at all before the fix, so nothing could rely on it finding one. The
  only change is that, while the mouse is down, a moving pointer over a rectangle with `pointerEvents: false` and no
  fill now reports that cell, as documented and as in mxGraph. No code has to be adapted.
- **Undo**: add a line to the `Unreleased` section of `CHANGELOG.md`.

## 5. Pull request title

- **Question**: title of the pull request (no validation asked in this mode).
- **Choice**: `fix(events): find transparent rectangles while the mouse is down`, the subject of the fix commit, which
  describes the observable change rather than the `pointerEvents` default named by the issue.
- **Undo**: `gh pr edit <N> --title`.

## 6. Local review: one nit declined

- **Question**: the tests lens noted that the `MOUSE_DOWN` case still builds a `mousemove` DOM event. Change it?
- **Choice**: no. `InternalMouseEvent` only reads the coordinates, and `updateMouseEvent` takes the event name as a
  separate argument, which is what the case varies.
- **Undo**: build the DOM event from the event name in the test helper.

## 7. The two other differences of updateMouseEvent with mxGraph

- **Question** (asked by the user after the PR was opened):
  align with mxGraph the `getCellAt(..., true, true, ...)` arguments, where mxGraph passes `null, null`, and the
  `if (me.graphX == null || me.graphY == null)` guard dropped by maxGraph?
- **Options**: leave both; align them in this pull request; a separate pull request.
- **Choice**: leave both, no change in this pull request and no separate one, **decided by the user** (answer of
  2026-12-14), confirming my first autonomous choice. Reasons from the analysis:
  - The arguments are equivalent: mxGraph turns `null` into `true` in `getCellAt`, maxGraph has `true` as parameter
    default. Introduced on purpose by 889156b314f5672dcc31227d60830a0ced815771 (PR 16) when the parameters got typed.
  - The guard was removed by 648e324cc06254c90694347dc216ac008aa63697, forced by
    bc400a3ae34144915126f4b0d8a93c13789e67dd which made `graphX` and `graphY` numbers initialised to `0`. Every
    caller of `fireMouseEvent` in the library builds a fresh event, so no library path sees a difference. Restoring
    it needs a public type change of `InternalMouseEvent` or extra state, for the sole case of an application firing
    the same event twice.
- **Undo**: a separate pull request restoring the guard, with nullable `graphX` and `graphY` or a private flag.

## 8. CodeRabbit: search at the pan-adjusted point

- **Question**: CodeRabbit noted that the restored search tests the container point `pt`, which still includes the
  pan offset applied to the display while panning, so it reports a rectangle at its unshifted position. mxGraph 4.2.2
  and current draw.io pass `pt` as well. Keep the mxGraph parity, or search at `me.graphX` and `me.graphY`?
- **Options**: decline for parity with mxGraph; fix in this pull request; a separate pull request.
- **Choice**: fix in this pull request. Two tests reproduced it (a rectangle displayed under the mouse after a pan was
  missed, one moved away by the pan was still found). The bug is inherited from mxGraph, but it was unreachable in
  maxGraph before this fix since the search found nothing, so this pull request is what would expose it. Without a
  pan, both points are equal and nothing changes. This is the one place where the pull request deliberately departs
  from mxGraph; a code comment says so.
- **Follow-up from the local review of that fix**: when `panGraph` scrolls a container with scrollbars instead of
  shifting the display (`useScrollbarsForPanning` and `hasScrollbars`), `PanningManager` stores the scrolled distance
  in `panDx` and `panDy` during an autoscroll, while the container point already matches the cell states. Always
  using `me.graphX` would then miss the rectangle under the mouse, a regression compared with mxGraph for drag and
  drop with autoscroll. Options: always the graph point (fixes the shifted display, breaks the scrolled container),
  always the container point (mxGraph parity, keeps the CodeRabbit bug), or follow the branch of `panGraph`. Chose the
  last one, the only one right in both modes, with a test for each.
- **Undo**: revert the commits `fix(events): search transparent rectangles at the pan-adjusted point` and
  `fix(events): keep the container point when panning scrolls the container`, which brings back the mxGraph
  behaviour.

## 9. CodeRabbit pass not required

- **Question**: CodeRabbit's shared free quota refused four requests. Is its pass required for the pull request to be
  stable?
- **Choice**: not required, **decided by the user** (2026-12-14): the local review cycles are enough when CodeRabbit
  does not answer because of the rate limit. In the end the fifth request was accepted, so its review was handled
  (decision 8).
- **Undo**: nothing to undo.

## 10. Local review cycle 4: points declined

- **`hasScrollbars` on every mouse move while the mouse is down** (correctness lens, minor): kept. It only runs when
  native hit detection found no cell, after a short-circuit on `useScrollbarsForPanning`, and `getComputedStyle` costs
  far less than the `getCellAt` search that follows.
- **No vertical pan in the tests** (tests lens, nit): declined. `graphY` and `panDy` go through the same expressions
  as their x counterparts.
- **PanningManager ignores `useScrollbarsForPanning`** (correctness lens, pre-existing): with that flag false and a
  scrollable container, an autoscroll shifts the display while recording a pan offset of about 0, and its `stop`
  never undoes the shift. The search behaves as before in that case. Left for a separate issue, reported to the user.
- **Undo**: none needed.
