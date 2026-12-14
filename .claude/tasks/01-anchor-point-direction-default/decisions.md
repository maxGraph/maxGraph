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
