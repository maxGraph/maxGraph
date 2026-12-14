## Problem

When a parent is resized with `recursiveResize` enabled, `scaleCell` scales each child with `Geometry.scale`, then corrects its size according to the `resizeWidth` and `resizeHeight` styles. The migration from mxGraph turned the `== '1'` / `== '0'` comparisons into a truthiness check, so an unset style behaved like `false`: the children were moved but kept their size, and `aspect: 'fixed'` was ignored.

## Fix

As in mxGraph 4.2.2 and draw.io, an unset style now keeps the size computed by `Geometry.scale`.

| `resizeWidth` | Before | After (mxGraph, draw.io) |
|---|---|---|
| `true` | width `w * dx` | same |
| `false` | width kept | same |
| not set | width kept | scaled with the parent, respecting `aspect: 'fixed'`; kept for a relative geometry |

A vertex with a relative geometry still keeps its size whatever the style, because `isCellLocked` returns `true` for it, so it is not resizable. This is the same in mxGraph and is unchanged; the tests override `isCellLocked` to check the style table on relative geometries too.

The values `0` and `1` produced by the XML deserialization of mxGraph and draw.io files behave as `false` and `true`, as in mxGraph.

## Notes

- **Behavior change**, listed in the CHANGELOG: applications enabling `recursiveResize` (disabled by default) with children that set neither style now see these children scaled. Setting `resizeWidth: false` and `resizeHeight: false` keeps the previous result.
- The JSDoc of both styles no longer says `@default false` and describes the three states. The JSDoc of `recursiveResize` now says that it scales the children.
- The `Constituent` story enables `recursiveResize` with a child setting neither style: that child now scales with its parent, as in the original mxGraph example.

## Tests

The tests of the unset cases (absolute geometry, one axis unset, `aspect: 'fixed'`) failed before the fix: the child stayed 50x50 instead of 100x100, and 50x50 instead of 75x75 with `aspect: 'fixed'`. The other cases (`true`, `false`, relative geometries, XML numbers) pass before and after, and guard against over-correcting.

Closes #1344

🤖 Generated with [Claude Code](https://claude.com/claude-code) (Claude Opus 5.5)
