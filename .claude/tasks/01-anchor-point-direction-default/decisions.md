# Decisions taken without the user, issue #1346

## 1. Ask a clarity question before starting?

- Options: ask the coordinator, or go on.
- Choice: go on. The issue gives the code, the reproduction, the expected behaviour (unset rotates, `false` keeps the
  current behaviour) and the mxGraph reference. Current draw.io (`origin/HEAD` 9d42d1cbb3b3043971f8fbebf5b2e932db154897)
  reads the style with the same default `1` as mxGraph, so this is a migration regression, not a deliberate divergence.

## 2. Fix shape

- Options: `?? true` inline, `!isNullish(...) ? ... : true`, or a `Boolean(...)` conversion as for `entryPerimeter`.
- Choice: `vertex.style.anchorPointDirection ?? true`, the form given verbatim by
  `.claude/rules/architecture/coding-practices.md`. The value is only used as a condition, so no `Boolean()` is
  needed: the numbers `0` and `1` the XML codecs may produce are handled by truthiness after the default.

## 3. CHANGELOG entry

- Options: no entry (plain fix), or a "Behavior Changes" entry.
- Choice: a "Behavior Changes" entry under Unreleased. Diagrams using `direction` with fixed connection points get
  different connection points, and users relying on the old ones must set `anchorPointDirection: false`. Same
  treatment as the `entryPerimeter`/`exitPerimeter` default fix in 0.25.2. Not TypeScript specific.
- Undo: drop the entry from `CHANGELOG.md`.

## 4. Review cycle 1, correctness: the string `'false'` from XML still rotates

- Finding: `convertStyleFromString` and `StylesheetCodec` only convert numeric strings, so `anchorPointDirection=false`
  in an XML style stays the truthy string `'false'`.
- Options: handle the string here, or decline.
- Choice: decline. It predates the change and affects every boolean style, so it belongs to the deserialization of
  boolean styles, not to this default. mxGraph and draw.io write `anchorPointDirection=0`, which becomes the number
  `0` and disables the rotation as expected.
- Undo: open a follow-up issue on the deserialization of boolean styles written as `true`/`false`.

## 5. Review cycle 1, docs: both findings applied

- The `.claude/rules` sentence citing `anchorPointDirection` as still unfixed, and the missing link from the JSDoc of
  `direction` to `anchorPointDirection` (a nit, applied because it is cheap and helps readers).

## 6. Review cycle 1, tests

- Applied: a `false` case on the perimeter path, and the unset/true/false tests merged in a `describe.each`
  crossed with the perimeter flag. Checked that reverting the fix still fails the 6 unset cases.
- Declined: coverage of offsets, `flipH`/`flipV` and `rotation` combined with the direction. That code is unchanged by
  the fix, which only changes the default of the condition.
- Kept: the `no direction` test, which passes before and after the fix on purpose, as a control.

## 7. Review cycle 2, tests: three nits declined

- `perimeter true` does not exercise a real projection: declined, the cases check the rotation of the bounds that the
  flag guards before the projection, and the expected points lie on the vertex boundary so a rectangle projection
  leaves them in place.
- No `east` case and no `true` without direction: declined, both add a rotation of 0, so no coverage.
- Awkward generated test names: declined, cosmetic.

## 8. Review cycle 2, docs

- Applied: the CHANGELOG said the old placement was "as for the `east` direction", which is wrong for a flipped vertex
  since the swap of `flipH` and `flipV` for north and south sits outside the `anchorPointDirection` guard. Reworded.
- Declined (pre-existing, out of scope): `StencilShape` reads `pointerEvents ?? false` while the JSDoc says
  `@default true`. A candidate follow-up issue, together with the truthiness read of `pointerEvents` in `EventsMixin`.

## 9. Review cycle 3, docs: the new wording was still inexact

- Finding: "placed as if the vertex had no direction" is false for a flipped north or south vertex, since the flip swap
  depends on the direction whatever the flag. Applied: the entry now only says the points were not rotated before,
  which is exactly what the flag controls.
- Validation note: the first full test run failed on 6 `false` cases because the tests lens was mutating
  `ConnectionsMixin.ts` at the same time. Re-run alone: 849 passed.

## 10. Review cycle 4, docs: optional style nit declined

- Suggested merging "They were not rotated before." into the previous sentence. Declined: the sentence opens with
  "When it is not set", so "before" reads clearly, and every claim was confirmed exact. Review clean after 4 cycles.

## 11. Pull request title

- Choice: `fix(connections): default anchorPointDirection to true`, the subject of the fix commit.
- Undo: `gh pr edit <N> --title`.
