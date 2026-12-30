# Improve the internal nullish management of packages/core

Structured with the 4D framework.

## Goal

The code inherited from the mxGraph migration still holds many `x == null` / `x != null` checks. Replace them, so that
the code is ready for a later move from `null` to `undefined`:

- by plain truthiness (`if (x)`, `if (!x)`) for object, array and function references;
- by `isNullish` from `internal/utils.ts` for `number`, `string`, `boolean` (when `false` differs from absent),
  `unknown` and `any`;
- by `?.` and `??` where a null check only guards a property access or a method call, or provides a default.

Keep an explicit `null` or `undefined` check only where the two must be distinguished, with a comment saying why.

The rule already exists in `.claude/rules/architecture/coding-practices.md` (with the `VertexHandler.index` example).
Check that it covers `unknown` and `any` explicitly, and complete it if not.

Scope: the whole repository, `packages/core/src` first, then the core tests, `packages/ts-support`, the Storybook
stories of `packages/html`, the example packages and the code snippets of `packages/website`. Report each area
separately, since the PRs will follow that split.

## Way of working

EPTC, TDD. This session runs the **Explore** phase only, then stops for my review.

### Explore deliverable

`.claude/tasks/02-explore/explore.md`, containing:

1. **Inventory** per area and per folder: number of `== null`, `!= null`, `=== null`, `!== null`,
   `=== undefined`, `!== undefined`, and of null-guarded accesses convertible to `?.` / `??`. Give the command used, so
   the count can be re-run as the progress metric.
2. **Risky existing truthiness checks**: `if (x)` / `if (!x)` / `x ||` on a value whose type includes `number`,
   `string`, `boolean`, `unknown` or `any`, where `0`, `''` or `false` would be treated as absent. Each with file, line,
   type, and whether it is a real bug. These are fixes, and each needs a failing test first.
   For each one, also find **when it was introduced**: already in the mxGraph JavaScript code and carried over by the
   migration, during the migration itself, or in a release after `v0.1.0` (give the commit, PR and release). Do this
   investigation **after** the local branch search below has finished, since my branches may already hold fixes or
   notes about some of these checks: reuse what they found rather than starting over.
3. **Places where null and undefined must stay distinguished** (style keys where `null` overrides the stylesheet
   default, serialization, public API contracts).
4. **ESLint**: which rules could enforce the target and stop regressions. Verify on the typescript-eslint site rather
   than from memory, at least `prefer-nullish-coalescing`, `prefer-optional-chain`, `eqeqeq`,
   `strict-boolean-expressions`, `no-restricted-syntax`. Say what each one catches, its false positives, and whether
   it needs type information (cost on `npm run lint`).
5. **Test coverage** of the folders with the most changes, to decide where characterization tests are needed before
   refactoring, possibly in separate PRs.
6. **PR split proposal**: small PRs, one folder at a time, mechanical behaviour-preserving changes apart from bug
   fixes. For each: folders, expected size, tests needed first.
7. **Bundle size baseline**: raw minified bytes (not gzip) of the example packages, from
   `scripts/build-all-examples.bash` on `main`, to compare each PR against.

### Run in parallel (subagents, read-only)

- **Local branches**: search my local branches for nullish or falsy-check fixes already started. Ignore every branch
  starting with `save/` (old branches I keep just in case). For each relevant branch: name, commits, what it fixes,
  whether it is already merged. Its result feeds the "when introduced" investigation of item 2 above.
- **History**: search the commits since tag `v0.1.0` for fixes of wrong falsy or null checks. Write the result to
  `.claude/tasks/02-explore/falsy-fixes-history.md`, grouped by release. It stays in the task folder for now; if it
  turns out useful beyond this effort, I will decide whether to promote it to `docs/analyses/`.

  ```
  ## 0.x.y (YYYY-MM-DD)
  - PR #<number> <title>
  ```

  Include the `VertexHandler` `if (handle)` fix (handle is a number that can be 0), which I believe was already fixed:
  confirm it with the commit and PR.

Tell me for each finding whether it comes from your reading or from a subagent, and verify the findings that will
drive a change.

## Success criteria (for the whole effort, measured per PR)

- the raw minified size of the example bundles decreases, or stays equal for test-only PRs;
- the `== null` / `!= null` count of the targeted folder drops to zero, except the documented exceptions;
- every behaviour change (risky truthiness fixes) has a test that fails before the fix;
- `npm test -w packages/core` and `npm run lint` pass.

## Constraints

- No commit, push, issue or PR in this session. I will create the umbrella "modernization" issue (`for of`, default
  params, nullish checks) after reading the explore report.
- Ask before a heavy node run (`npm install`, building every example).
- Save in my **global** memory (all projects, not this one only) that branches starting with `save/` are old branches I
  keep just in case and must be ignored when searching for previous work.
