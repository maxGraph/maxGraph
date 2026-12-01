# Explore: improve the internal nullish management

- **Written with**: Claude Code (Claude Opus 5.5)
- **Prompt**: [`../_initial-prompt.md`](../_initial-prompt.md)
- **Code read at**: `4fb54383a24f4235139bf9a114565d025aa6d3d2` (`main`, the branch only adds task files and a lockfile sync)
- **Date**: 2026-11-29

Source of each finding: **[me]** read or measured in the main session, **[agent]** reported by a subagent and not
re-checked, **[agent, checked]** reported by a subagent and re-checked in the sources.

## 1. Summary

- `packages/core/src` holds **1276 loose comparisons** (`== null` 248, `!= null` 1028) and 82 strict ones
  (`=== null` 28, `!== null` 39, `=== undefined` 5, `!== undefined` 10). The stories of `packages/html` hold 171 more.
  Tests, `ts-support`, the examples and the website have practically none. **[me]**
- Five truthiness checks are **real behaviour bugs** today, four of them lost defaults that mxGraph had. None is
  tracked by an issue or a PR. **[agent, checked]** See section 3.
- No ESLint rule of the current config checks any of this. `eqeqeq` (no type information, autofix only for trivial
  cases) catches `== null` / `!= null`. `strict-boolean-expressions` catches the risky truthiness checks but needs
  type-aware linting. `prefer-nullish-coalescing` (named in the original prompt) does **not** flag `if (x != null)`:
  it is about `||` versus `??`. **[agent]** from the typescript-eslint and ESLint pages, see section 6.
- The rule of `.claude/rules/architecture/coding-practices.md` named `number`, `string` and `boolean`, **not `any`
  nor `unknown`**, and its `paths` frontmatter limits it to `packages/core/src/**`. **[me]** Updated on this branch,
  see item 6 of section 8.
- **No open pull request deals with the topic.** **[me]** See section 5.
- Coverage of core is 51.5 % of lines and 37.4 % of branches, very uneven between folders. **[me]** See section 7.
- Bundle size baseline: CI run 46235799326 of `main`, see section 9. **[me]**

## 2. Inventory

Command, from the repository root: `.claude/tasks/02-explore/count-null-checks.sh <dir>...`. It counts with `grep`,
comments included, so it slightly over-counts; it is meant as a progress metric, re-run on each PR.

### Per package

| Area | `== null` | `!= null` | `=== null` | `!== null` | `=== undefined` | `!== undefined` | `isNullish(` |
|---|---|---|---|---|---|---|---|
| `packages/core/src` | 248 | 1028 | 28 | 39 | 5 | 10 | 49 |
| `packages/core/__tests__` | 1 | 0 | 0 | 2 | 0 | 0 | 2 |
| `packages/html` (stories, JS and TS) | 31 | 140 | 1 | 0 | 1 | 2 | 2 |
| `packages/website/docs` | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `packages/ts-support`, every example package, `packages/website/src` | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

### Per folder of `packages/core/src`

| Folder | `== null` | `!= null` | `=== null` | `!== null` | `===`/`!== undefined` |
|---|---|---|---|---|---|
| `view/layout` | 65 | 210 | 0 | 2 | 0 |
| `view/handler` | 25 | 133 | 4 | 9 | 0 |
| `view/style` | 21 | 98 | 0 | 1 | 1 |
| `serialization` | 24 | 85 | 0 | 0 | 0 |
| `util` | 15 | 75 | 1 | 4 | 12 |
| `view/plugin` | 14 | 68 | 7 | 13 | 0 |
| `view/cell` | 16 | 48 | 2 | 0 | 1 |
| `gui` | 7 | 54 | 0 | 0 | 0 |
| `view/mixin` | 15 | 41 | 3 | 2 | 0 |
| `view/other` | 8 | 49 | 0 | 4 | 0 |
| `view/canvas` | 7 | 38 | 0 | 1 | 0 |
| `view` root files (`GraphView`, `GraphDataModel`, `AbstractGraph`, `GraphSelectionModel`) | 17 | 64 | 1 | 0 | 0 |
| `editor` | 10 | 26 | 0 | 0 | 0 |
| `view/animate` | 3 | 14 | 0 | 0 | 0 |
| `view/shape` | 1 | 11 | 0 | 2 | 0 |
| `i18n` | 0 | 6 | 0 | 0 | 0 |
| `view/event` | 0 | 3 | 1 | 1 | 1 |
| `view/undoable-change` | 0 | 2 | 1 | 0 | 0 |
| `view/geometry` | 0 | 0 | 8 | 0 | 0 |
| `Client.ts` | 0 | 3 | 0 | 0 | 0 |

### Type-aware scan

To find what `grep` cannot, I ran a temporary type-aware ESLint config,
[`nullish-scan.eslint.config.mjs`](./nullish-scan.eslint.config.mjs), on core sources, core tests and stories. It
takes about 26 s. **[me]**

```bash
npx eslint -c .claude/tasks/02-explore/nullish-scan.eslint.config.mjs --no-inline-config -f json -o scan.json \
  packages/core/src packages/core/__tests__ packages/html/stories
```

| Rule | core src | TS stories |
|---|---|---|
| `eqeqeq` (`always`) | 1390 | 75 |
| `strict-boolean-expressions` (strings, numbers, nullable primitives, `any` all disallowed; nullable objects allowed) | 571 | 218 |
| `no-unnecessary-condition` | 688 | 6 |
| `prefer-nullish-coalescing` | 234 | 6 |
| `prefer-optional-chain` | 142 | 3 |

- `eqeqeq` reports more than the `grep` count because it also flags `==` against non-null values.
- `strict-boolean-expressions` in core src, by kind: `any` 242, nullable object (allowed by the option, counted for
  information only, 193 over core and stories), nullable string 113, nullable boolean 83, string 77, number 34,
  nullable number 29, other 13.
- `prefer-nullish-coalescing` splits into `||` that could be `??` (119), `x != null ? x : d` ternaries (60) and
  `if (x == null) x = d` assignments (61). The two last kinds are mechanical and behaviour preserving.
- **The 107 test files were not analysed**: the scan reported a parsing error for each, because the project service
  does not pick `packages/core/tsconfig.test.json`. Fixed by task 1: the tests now have their own block naming that
  project, 0 fatal error, and the 108 test files give 11 findings (5 `no-unnecessary-condition`, 4 `eqeqeq`, 2
  `strict-boolean-expressions`). The findings on the sources are unchanged.

## 3. Risky truthiness checks and where they come from

Reviewed: every number and nullable number reported by `strict-boolean-expressions` in core src, every nullable
boolean, and the `||` defaults that are not `|| 0`, `|| null`, `|| false`, `|| ''`. Not reviewed one by one: the 242
`any`, the 190 strings and nullable strings (an empty string read as absent is the intended meaning in most of them).
Origins traced after the local branch search, which already knew about the first item. **[agent, checked]** unless
noted.

### Real bugs

| # | Code | mxGraph 4.2.2 | Origin | Effect |
|---|---|---|---|---|
| B1 | `serialization/codec/StylesheetCodec.ts:178` `if (value) { style[key] = value; }` | `if (value != null)` | PR #723 (`1253ea9eb0014be5e5d145400197797c476103af`, 0.17.0), a refactor | A stylesheet entry whose value is `0` (or `''`) is dropped on decode. Noted as a TODO on the local branch `refactor/check_nullish_instead_of_only_null`, never fixed. **[me]** checked |
| B2 | `view/mixin/CellsMixin.ts:1175-1185` `scaleCell`: `if (style.resizeWidth) ... else if (!style.resizeWidth)`, same for height | `== '1'` / `== '0'`, so unset keeps the result of `geo.scale` ([mxGraph.js:5985](https://github.com/jgraph/mxgraph/blob/ff141aab158417bd866e2dfebd06c61d40773cd2/javascript/src/js/view/mxGraph.js#L5985-L5998)) | Migration, before v0.1.0 (seen in `bc400a3ae34144915126f4b0d8a93c13789e67dd`, 2021) | Unset behaves as `false`: children of a resized parent keep their width and height. `CellStyle.resizeWidth` documents `@default false`, mxGraph documents "not defined". So the doc matches the code, and both differ from mxGraph: fixing it is a behaviour change, to decide |
| B3 | `view/mixin/EventsMixin.ts:406` `state.style.pointerEvents \|\|` | `getValue(style, STYLE_POINTER_EVENTS, '1') == '1'` ([mxGraph.js:12698](https://github.com/jgraph/mxgraph/blob/ff141aab158417bd866e2dfebd06c61d40773cd2/javascript/src/js/view/mxGraph.js#L12694-L12700)) | Migration, `61648e43ce2c9df3e847e89ea86d72ae0ed83e26` (2021, v0.1.0) | `CellStyle.pointerEvents` is documented `@default true` and treated as `false` when unset: a cell with `fillColor: 'none'` is not found by `getCellAt` during a mouse move without a native hit |
| B4 | `view/mixin/ConnectionsMixin.ts:226` `if (vertex.style.anchorPointDirection)` | `getValue(style, STYLE_ANCHOR_POINT_DIRECTION, 1) == 1` ([mxGraph.js:6898](https://github.com/jgraph/mxgraph/blob/ff141aab158417bd866e2dfebd06c61d40773cd2/javascript/src/js/view/mxGraph.js#L6898-L6899)) | Migration, `648e324cc06254c90694347dc216ac008aa63697` (2021, v0.1.0); faithful just before | `CellStyle.anchorPointDirection` is documented `@default true` and treated as `false` when unset: fixed connection points of a vertex with a `direction` are not rotated. Same bug class as #570 (`editable`) and #385 (`foldable`). Not reproduced yet |
| B5 | `view/shape/node/TextShape.ts:532` `if (ow && oh)` | `if (ow != null && oh != null)` ([mxText.js:608](https://github.com/jgraph/mxgraph/blob/ff141aab158417bd866e2dfebd06c61d40773cd2/javascript/src/js/shape/mxText.js#L608)) | Migration, `0453da274fbbeba4b7a457daec1cd9ad6db4abe0` (2021, v0.1.0) | A measured 0x0 label keeps the previous bounding box instead of a 0-size one. Overlaps issue #1341 (0x0 `TextShape` overlays of bpmn-visualization must keep being exported) |

### Differences that are not reachable or not meaningful

| Code | Verdict |
|---|---|
| `view/shape/Shape.ts:1137` `rot += this.verticalTextRotation \|\| -90` | Port workaround, already documented in the JSDoc by #1181. `0` cannot be set, the default behaves as mxGraph |
| `view/handler/VertexHandler.ts:587` `st ? new Rectangle(...) : hit` | mxGraph `st != null`. `st` is 0 only when stroke width and tolerance are both 0, then the hit rectangle is used: harmless |
| `view/handler/EdgeHandler.ts:389` `if (pstate.style.rotation)` | Rotation 0 and unset give the same result |

### Inherited from mxGraph, same behaviour

`CellsMixin.ts:977-989` (`fontSize`, `imageWidth`, `imageHeight` `||` defaults), `CellRenderer.ts:885,888`
(`style[styleName] || defaultValue`), `Effects.ts:177-180` (`step || 40`, `delay || 30`, `from || 100`),
`MaxForm.ts:125` (`rows || 2`), `CellsMixin.ts:357` (`style[key] || 0`), and the `document.body.clientHeight ||` family
of `gui/` and `editor/`. Converting them to `??` changes the behaviour for a value of `0`: keep them out of the
mechanical PRs, and decide case by case (most are harmless, `Effects` `from || 100` turns a fade from opacity 0 into a
fade from 100). `Manhattan.ts:67` (`gy || gx`) comes from an external port, not from mxGraph (#232).

## 4. Places where null and undefined must stay distinct

**[me]** from the 82 strict comparisons of core src.

- `view/style/Stylesheet.ts:186` `cellStyle[key] !== undefined`: a `null` style key overrides the stylesheet default,
  an `undefined` one does not. Already relied upon by #1310. Must stay.
- `util/styleUtils.ts:425-428` `setStyleFlag`, `value === undefined`: three-state on purpose since #377.
- `util/EventUtils.ts` and `util/styleUtils.ts:259-264`: feature detection on browser objects
  (`mozInputSource !== undefined`, `pageXOffset !== undefined`). Not a nullish check, leave them.
- `util/ObjectIdentity.ts:47` already checks both: becomes `isNullish`.
- `view/geometry/Geometry.ts:351-358` `equals`: `=== null` on both sides. The fields are typed `T | null`, an
  `undefined` assigned from JS would break the equality. Candidate for `isNullish`, with a test.
- The many `=== null` on fields initialised to `null` (`EdgeHandler.index`, `VertexHandler.index`, `startX`, `error`,
  `CellEditorHandler.align`, `SelectionHandler.originalPointerEvents`, ...) and on parameters defaulting to `null`
  (`CellsMixin.alignCells(param = null)`, `setCellStyleFlags(value = null)`): today they work, they become wrong the day
  the type widens to `undefined`. That drift is exactly what the rule warns against, convert them to `isNullish` for
  numbers, truthiness for references.

## 5. Previous work found

### Local branches

**[agent]** 65 branches checked, `save/*` ignored.

| Branch | State | Content |
|---|---|---|
| `fix/VertexHandler_investigations` | not on any remote, superseded | `d6e27da357d9b5d950a5a7352bcd5c031c46cdd3` (2024-06-29): `if (handle)` to `if (handle != null)`, "handle may be equal to zero". Fixed on main by #968. Its TODOs (`!= null` not needed, `for...of`) are not done |
| `refactor/check_nullish_instead_of_only_null` | not on any remote | `caa26885342911960f653a68655d9c9f77779c42`: only a TODO on the B1 StylesheetCodec bug |
| `refactor/prefer_use_nullish_coerc_to_xor` | not on any remote, stale paths (`view/mixins/`) | WIP `\|\|` to `??` in 17 files (`PolylineShape`, `ImageShape`, handlers, `FastOrganicLayout`, `PartitionLayout`, mixins, `TrianglePerimeter`, 2 stories), with a regression comment in `PolylineShape`. Usable as an inventory of `\|\|` candidates, each hunk to re-check |
| `feat/890-edgehandler_only_default_in_basegraph` | pushed, not on main | `e4f1b7beda5a1d7df97aec3f201fa3a9d6c7d208`: rule wording that extends the nullish rule to `packages/core/__tests__/**` and mentions `strict-boolean-expressions`; `7012eb0992652b815c3e476d226e416a7724c1b9`: one `isNullish` on a factory turned into truthiness in `AbstractGraph.ts` |
| `fix/xml-boolean-deserialization` | pushed, no PR, 33 commits | Boolean decoding in the codecs. Touches the `StylesheetCodec` area: check for overlap before fixing B1 |

### Open pull requests

**[me]** The 12 open PRs of `maxGraph/maxGraph`, checked on 2026-11-29: **none deals with nullish checks, falsy checks
or any of the five bugs**. Their diffs only move existing `!= null` checks around, or convert one or two of them on the
way:

| PR | Overlap with this work |
|---|---|
| #1231 `refactor!: extract the event names from InternalEvent into EventNames` (draft, 94 files) | Touches `CellsMixin`, `ConnectionsMixin` and `EventsMixin` (one hunk at line 398, next to B3) for the event names only. Widest textual conflict risk with every folder PR |
| #1134, #1135, #1136, #1132 `refactor(graph): move ... members to ... mixin` (drafts) | Move code, with its `!= null` checks, from `AbstractGraph` to the mixins (`CellsMixin` lines 49 to 196 for #1134, far from B2). Conflicts with the `view` root files and `view/mixin` PRs |
| #616 `refactor(type)!: use explicit parameters in all functions` (draft, 47 files) | Turns 2 `if (funct != null) funct(...)` into `funct?.(...)`, touches `CellsMixin` and `eslint.config.mjs` (line 66, not the rules this work would add) |
| #957 `feat(VertexHandler): add margin and preview shape matching options` (draft) | One `?.` in a JSDoc example of `VertexHandler` |
| #149 `New pinch touch zoom [draft]` | Stale paths (`view/mixins/`), moves `!= null` checks of the `Touch` story |
| #1318, #1250, #1330, #1321 | No overlap |

So nothing to reuse. The overlap is a **constraint for the plan**, which decides which of these PRs must be merged
before the work starts on the files they touch:

- **Mandatory**: every PR extracting members of `AbstractGraph` into a mixin or another file (#1132, #1134, #1135,
  #1136) is merged before any work here on `AbstractGraph` and on the mixins it targets. No time is to be lost
  rebasing either side.
- To decide in the plan for the others, #1231 first given its 94 files.
- This does not block the effort. `serialization`, `view/style`, `view/canvas`, `view/geometry` and `view/image` are
  touched by no open PR. #1231 touches most other folders but only a few files in each (event names: 3 files of
  `view/layout`, 4 of `view/cell`, 3 of `util`... against 21 of `view/mixin`); #616 is similar. These folders can be
  done first too, leaving aside the files the plan decides to wait for.

### History since v0.1.0

Fourteen behaviour fixes of wrong falsy or nullish checks, from 0.9.0 to 0.25.2, listed in
[`falsy-fixes-history.md`](./falsy-fixes-history.md). The VertexHandler fix is PR #968
(`0b9d1ddcb3606b3867e9165fd007a108fa058d7a`, 0.22.0). **[agent, checked]** for that one. Most of the others are the
same class as B3 and B4: a boolean style documented `@default true` read with truthiness (#385 `foldable`, #570
`editable`, #1160 `entryPerimeter`).

Refactors around `isNullish` already merged: #661 (made private), #732 (`isNotNullish` removed), #907 and #989
(signature and implementation), #1178 (rule scoped to falsy-capable types, 45 call sites audited, 3 moved to
truthiness). **[agent]**

## 6. ESLint

**[agent]** from https://typescript-eslint.io (docs v8.74.0) and https://eslint.org. The repository uses
`typescript-eslint` 8.72.1 with `configs.recommended`, without type information.

| Rule | Flags `if (x != null)` | Flags `if (count)`, `count: number \| null` | Type info | Fix |
|---|---|---|---|---|
| `eqeqeq` `"always"` (default `null: "always"`) | yes (and `== undefined`), not `=== null` | no | no | suggestion only for null comparisons |
| `no-restricted-syntax` with `BinaryExpression[operator='==='][right.raw='null']` and siblings | yes, whatever selector is configured | no | no | none |
| `@typescript-eslint/strict-boolean-expressions` | no, its own fix advice is `!= null` | yes (`allowNullableNumber: false` by default) | yes | suggestions only |
| `@typescript-eslint/prefer-nullish-coalescing` | no | no (`ignoreConditionalTests: true` by default) | yes | suggestions |
| `@typescript-eslint/prefer-optional-chain` | no, flags `a && a.b` and `a != null && a.b` chains | no | yes | autofix, unsafe ones as suggestions |
| `@typescript-eslint/no-unnecessary-condition` | only when `x` is never nullish | no | yes | suggestions; false positives on indexed access (`array[0] != null`) |

Consequences for the plan:

- `eqeqeq` is the cheap guard for the main goal. It can be enabled **folder by folder** with `files` overrides as each
  PR lands, so a migrated folder cannot regress, then globally at the end. The ~114 `==` comparisons against non-null
  values that it also flags in core src need to be handled in the same PRs.
- `strict-boolean-expressions` is what would have caught B1 to B5 and the 14 historical fixes, but it is noisy
  (571 in core src, 242 of them on `any`) and needs type-aware linting, a project-wide change of lint time and config.
  Proposal: keep the scan config of this folder as an **audit tool** used per PR, decide about enforcing it at the end.
- `prefer-optional-chain` has a real autofix and is the tool for the "`?.` instead of guarding null checks" topic.

## 7. Test coverage

**[me]** `npm test -w packages/core -- --coverage`, 101 suites, 816 tests, all passing.

| Folder | Lines | Branches | Loose checks |
|---|---|---|---|
| `view/image` | 96.5 % | 74.1 % | few |
| `internal` | 92.3 % | 70.0 % | 0 |
| `view/geometry` | 71.4 % | 67.1 % | 8 strict |
| `view/layout` | 80.6 % | 62.2 % | 275 |
| `view` root files | 65.7 % | 61.0 % | 81 |
| `serialization` | 73.1 % | 59.6 % | 109 |
| `view/cell` | 59.4 % | 51.5 % | 64 |
| `view/event` | 71.2 % | 45.0 % | 3 |
| `view/style` | 58.3 % | 44.4 % | 119 |
| `view/shape` | 45.7 % | 40.9 % | 12 |
| `util` | 52.9 % | 40.2 % | 90 |
| `view/undoable-change` | 65.3 % | 38.9 % | 2 |
| `view/canvas` | 49.7 % | 38.2 % | 45 |
| `view/mixin` | 41.5 % | 33.2 % | 56 |
| `view/handler` | 40.6 % | 23.8 % | 158 |
| `view/animate` | 40.6 % | 17.4 % | 17 |
| `view/plugin` | 36.8 % | 16.5 % | 82 |
| `i18n` | 43.5 % | 15.7 % | 6 |
| `view/other` | 21.0 % | 14.1 % | 57 |
| `editor` | 27.9 % | 9.5 % | 36 |
| `gui` | 21.7 % | 4.9 % | 61 |

Replacing `x != null` by `!isNullish(x)` is behaviour preserving by construction, and so is truthiness on a type that
is only object, array or function. The risk lies in the **type judgement** made for each site, not in the operator.
Tests are therefore needed where a site is converted to truthiness on a type that could hold a falsy primitive (`any`,
`unknown`, unions), and where coverage is low. `view/handler`, `view/plugin`, `editor`, `gui` and `view/other` would
need characterization tests before anything else than the strictly mechanical `isNullish` replacement.

## 8. PR split proposal

Principle: the mechanical PRs change no behaviour and need no new test where coverage exists. Each bug fix is its own
PR, with a failing test first, and a CHANGELOG decision since B2, B3 and B4 change a default users may rely on.

**Bug fixes, independent, can start now**

1. B1 StylesheetCodec drops `0`. Small, test in the codec tests. Check `fix/xml-boolean-deserialization` first.
2. B4 `anchorPointDirection` default. Same class as #570 and #385.
3. B3 `pointerEvents` default.
4. B2 `resizeWidth` / `resizeHeight` unset: align with mxGraph (decided), after the investigations listed in
   "Decision on B2" (section 10).
5. B5 `TextShape` 0x0 box: fold into the work on issue #1341 rather than a separate PR.

**Preparation**

6. Rule update, **done on this branch**: `any` and `unknown` named in the `isNullish` rule, boolean styles documented
   `@default true`, `||` defaults not mechanical, places where `null` and `undefined` stay distinct, linters that would
   enforce it. Its `paths` stay on `packages/core/src/**`: the other sections of the file (import extensions, logging)
   do not apply to tests and stories, so extending it as `e4f1b7beda` did needs per-section exceptions. To decide when
   the stories PR comes.

**Mechanical PRs, one folder per PR, in this order** (coverage first, then size), each enabling `eqeqeq` on its folder:

7. `view/layout` (275, best covered of the big ones)
8. `serialization` (109) after the B1 fix
9. `view` root files and `view/cell` (145)
10. `view/style` (119)
11. `util`, `i18n`, `Client.ts` (99)
12. `view/geometry`, `view/shape`, `view/canvas`, `view/event`, `view/undoable-change`, `view/image` (70)
13. `view/mixin` (56) after the B2 to B4 fixes
14. `view/handler` (158), possibly split, after characterization tests
15. `view/plugin` (82) after characterization tests
16. `view/other`, `view/animate` (74)
17. `editor`, `gui` (97), lowest coverage
18. stories of `packages/html` (171, mostly JS without types: by hand)
19. enable `eqeqeq` globally, decide about `strict-boolean-expressions`

The `?.` / `??` simplification (`prefer-optional-chain`, the 121 mechanical `prefer-nullish-coalescing` ternaries and
assignments) goes in the same folder PRs (decided). The characterization tests needed by `view/handler`,
`view/plugin`, `view/other`, `editor` and `gui` go in separate PRs, merged before the folder PR (decided).

## 9. Bundle size baseline

Raw minified sizes in kB, from the CI run 46235799326 of `main` at `4fb54383a24f4235139bf9a114565d025aa6d3d2`, read
with `.claude/shared/bundle-sizes/ci-bundle-sizes.sh csv 46235799326`. Identical to 0.25.2 in
`docs/examples-bundle-size/maxgraph-examples.csv` within 0.03 kB. **[me]**

| js-example | js-example-selected-features | js-example-without-defaults | ts-example | ts-example-selected-features | ts-example-without-defaults |
|---|---|---|---|---|---|
| 464.04 | 382.37 | 237.83 | 426.19 | 359.17 | 219.77 |

Expected direction: `x!=null` minifies to `null!=x` (7 characters), truthiness to `x`, `!isNullish(x)` to a call of a
renamed function (about 5 characters, unless terser inlines it). `?.` and `??` are kept as is with the ES2020 target.
So each mechanical PR should shrink the bundles slightly; measure it with the `pr-bundle-size` skill, which reads the
CI logs and needs no local build.

## 10. Open questions for the plan

- B2: **decided, align `resizeWidth` / `resizeHeight` with mxGraph**, see "Decision on B2" below.
- `?.` / `??`: **decided, in the same PRs as the null checks**, folder by folder.
- Characterization tests: **decided, in separate PRs**, merged before the PR changing the folder they cover.
- Enforce `eqeqeq` folder by folder as proposed, or only at the end?
- **Issues for the bugs (decided, to schedule in the plan)**: every bug of section 3 (B1 to B5) gets a GitHub issue
  carrying its full analysis: the faulty code, the mxGraph and draw.io behaviour, the origin (migration or commit, PR and
  release), the effect, and the investigations still to do. The history behind it goes either in an attached file or in
  a collapsible `<details>` block, so the issue stays readable. Each issue says that the bug was found by a systematic
  analysis of the nullish and falsy checks of the code base, not by a user report. To decide in the plan: one issue
  per bug, or a single issue listing them all, possibly as sub-issues of the umbrella "modernization" issue. The issues
  follow `.claude/rules/git/issue-labels.md` (bug template, Issue Type, no label with write access) and propose a
  milestone.
- Which open PRs must be merged before the work starts on the files they touch. Already decided: the extractions of
  `AbstractGraph` members (#1132, #1134, #1135, #1136) are mandatory prerequisites for `AbstractGraph` and the mixins
  they target; #1231 and the others to decide. Order the folder PRs so the untouched folders go first.
- Promote `falsy-fixes-history.md` to `docs/analyses/` or leave it in the task folder?

### Decision on B2: align `resizeWidth` / `resizeHeight` with mxGraph

**Behaviours compared.** `scaleCell` runs `geo.scale(dx, dy, aspect === 'fixed')`, then corrects the result with the
style. It is called by `resizeChildCells`, only when `recursiveResize` is enabled (`false` by default,
`AbstractGraph.ts:359`).

| `resizeWidth` | mxGraph and draw.io today | maxGraph today |
|---|---|---|
| `true` / `'1'` | width `w * dx`, even for a relative geometry | same |
| `false` / `'0'` | width kept | same |
| unset | result of `geo.scale`: scaled for an absolute geometry (respecting `aspect: fixed`), kept for a relative one | width kept, as for `false` |

So today, a parent resized with `recursiveResize` moves its absolute children (scaled `x` and `y`) but keeps their size,
where mxGraph scales them proportionally. draw.io still has the three states (`jgraph/drawio` at
`44dc33fb1ec64c9675b4346e667191a4e0de24de`, `src/main/webapp/mxgraph/src/view/mxGraph.js:6435`). **[me]**

**Why align.** `if (style.resizeWidth) ... else if (!style.resizeWidth)` is a redundant test, the trace of a mechanical
conversion of `== '1'` / `== '0'` that lost the unset case, not a design choice. Proportional scaling is what a
recursive resize means, and it is what users coming from mxGraph or draw.io expect. The impact is limited to
applications enabling `recursiveResize` with children that do not set the style.

**Investigations to do before the fix**, the analysis above comes from reading the code only:

- Reproduce both behaviours, in a test or a story: parent resized with `recursiveResize`, absolute child without the
  style, child with `aspect: 'fixed'`, child with a relative geometry, child with the style set to `true` and `false`.
- Write the failing test first (absolute child without the style is resized proportionally), then the fix: tell unset
  apart from `false` (`=== true` / `=== false`, or a form with `isNullish`).
- Check the other readers of `resizeWidth` / `resizeHeight`, if any, for the same lost third state.
- Rewrite the documentation of `CellStyle.resizeWidth` and `resizeHeight` (`types.ts:695-707`): describe the three
  states and drop `@default false`, wrong with the mxGraph semantics. Its current "even if the cell geometry is
  relative" is mxGraph wording that only makes sense with that semantics.
- Add a CHANGELOG entry: behaviour change coming from a fix, for applications enabling `recursiveResize`.

## Key files

- `packages/core/src/internal/utils.ts:45` - `isNullish`
- `.claude/rules/architecture/coding-practices.md:15-66` - the nullish rule
- `eslint.config.mjs:86-94` - `no-restricted-syntax`, where a null selector could be added
- `packages/core/src/types.ts:99-104, 669-672, 705-708` - documented defaults of `anchorPointDirection`,
  `pointerEvents`, `resizeWidth`
- `packages/core/src/serialization/codec/StylesheetCodec.ts:178`,
  `packages/core/src/view/mixin/CellsMixin.ts:1175`, `packages/core/src/view/mixin/EventsMixin.ts:406`,
  `packages/core/src/view/mixin/ConnectionsMixin.ts:226`, `packages/core/src/view/shape/node/TextShape.ts:532` - the
  five bugs
- `packages/core/src/view/style/Stylesheet.ts:186` - the null versus undefined distinction that must stay
