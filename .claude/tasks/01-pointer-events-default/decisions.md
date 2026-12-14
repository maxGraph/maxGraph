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
- **Choice**: A. The question was sent to the coordinator, which stopped without answering and asked to decide.
  A is the only option that makes the fallback do what it is there for (find a transparent rectangle with
  `pointerEvents: false` while the mouse is down), and it keeps the unset and `true` cases unchanged.
- **Undo**: revert the fix commit and keep only the `?? true` part.

## 2. `AbstractGraph.paintBackground`

- **Question**: the field is no longer read by the filter, and nothing else in the core reads it. Deprecate it, remove
  it, or leave it?
- **Options**: leave it; mark it `@deprecated`; remove it (breaking change).
- **Choice**: leave it untouched. It is public, and its purpose is unclear (mxGraph has no such field on mxGraph), so
  deciding its fate belongs to a separate change.
- **Undo**: nothing to undo.

## 3. No comment on the issue

- **Question**: the analysis of the issue is inverted (an unset `pointerEvents` is skipped by this fallback in mxGraph
  too, since native hit detection finds the cell). Post a correcting comment on the issue?
- **Options**: comment on the issue; explain it in the pull request description only.
- **Choice**: pull request description only. It is less outward-facing, and the user can still copy it to the issue.
- **Undo**: post the PR section as an issue comment.

## 4. No CHANGELOG entry

- **Question**: the fix changes a behaviour, should it get a CHANGELOG entry?
- **Options**: an entry under the behaviour changes; no entry.
- **Choice**: no entry. The fallback found no cell at all before the fix, so nothing could rely on it finding one. The
  only change is that, while the mouse is down, a moving pointer over a rectangle with `pointerEvents: false` and no
  fill now reports that cell, as documented and as in mxGraph. No code has to be adapted.
- **Undo**: add a line to the `Unreleased` section of `CHANGELOG.md`.
