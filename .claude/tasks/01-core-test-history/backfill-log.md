# Backfill log

How the coverage of the past releases was measured again (step 4 of `01-initial-prompt.md`), and what the measures
showed. The choices made along the way are in [`decisions.md`](./decisions.md).

## Method

- Calibration on `v0.25.0`: 63 suites, 575 tests, and the 8 coverage counts identical to the log the user gave. The
  method is validated.
- One temporary worktree outside the IDE project, reused for every tag: `git checkout` of
  the tag, `git clean -fdx`, then install and tests. Removed at the end.
- Node: `nvm install` then `nvm use` with the `.nvmrc` of the tag. Every release tag has a `.nvmrc`, so the CI config
  was never needed. `nvm install <major>` takes the latest patch of that major, not the patch used at release time;
  the exact version used is listed per tag below.
- Install: `npm ci` when the tag has a `package-lock.json`. `v0.2.0` to `v0.4.1` have none, so `npm install` resolves
  the dependencies of today within the ranges of `package.json`: the versions of jest and of its transformer may differ
  from the ones of the release.
- Command: always `npm test -w packages/core -- --coverage`. The counts come from the `Coverage summary` printed by the
  `text-summary` reporter. The tags before `v0.7.0` do not configure that reporter: their counts are computed from
  `packages/core/coverage/coverage-final.json`, written by the default `json` reporter of Jest, with the
  `istanbul-lib-coverage` of the tag, which is the library the text summary uses.
- A run whose tests fail but which prints its totals and coverage is recorded, and noted below. A run that gives no
  totals is skipped (row left empty) and noted below.

## Changes of the coverage configuration (`packages/core/jest.config.cjs`, `test` script)

- `v0.5.0`: `testMatch` restricted to `__tests__/**/*.{spec,test}.ts`. No effect on the coverage of the sources.
- `v0.6.0`: the `test` script becomes `jest --runInBand`. No effect on the counts.
- `v0.7.0`: `collectCoverageFrom: ['src/**/*.{ts,js}']` added. Before it, only the source files loaded by a test are
  counted. Expected to make the earlier totals much smaller, it does not: `v0.3.0` already totals 24 047 statements,
  against 24 387 at `v0.7.0`. The tests load nearly the whole package (through its index), so the totals stay
  comparable. Corrected after the measures, the first version of this note was a guess.
- `v0.13.1`: the transformer moves from `ts-jest` to `@swc/jest`. The coverage is computed on the code the transformer
  emits, so the totals change at that version without any change of the sources.
- `v0.21.0`: `moduleNameMapper` strips the `.js` extension of relative imports. Expected to have no effect, but
  `BranchesTotal` jumps from 12 250 (`v0.20.0`) to 15 469 while the other totals stay flat, see the observations
  below.
- `v0.25.2`: `setupFilesAfterEnv` destroys the graphs built by the test helpers after each test. No expected effect on
  the counts.

## Per tag

- `v0.2.0`: Node v16.20.2, npm install (no lockfile), `cd packages/core && npm test -- --coverage (lerna, no npm workspaces)`, coverage computed from coverage-final.json.
- `v0.2.1`: Node v16.20.2, npm install (no lockfile), `cd packages/core && npm test -- --coverage (lerna, no npm workspaces)`, coverage computed from coverage-final.json.
- `v0.3.0`: Node v16.20.2, npm install (no lockfile), `cd packages/core && npm test -- --coverage (lerna, no npm workspaces)`, coverage computed from coverage-final.json.
- `v0.4.0`: Node v16.20.2, npm install (no lockfile), `cd packages/core && npm test -- --coverage (lerna, no npm workspaces)`, coverage computed from coverage-final.json.
- `v0.4.1`: Node v16.20.2, npm install (no lockfile), `cd packages/core && npm test -- --coverage (lerna, no npm workspaces)`, coverage computed from coverage-final.json.
- `v0.5.0`: Node v18.20.8, npm ci, coverage computed from coverage-final.json.
- `v0.6.0`: Node v18.20.8, npm ci, coverage computed from coverage-final.json.
- `v0.7.0`: Node v18.20.8, npm ci.
- `v0.8.0`: Node v18.20.8, npm ci.
- `v0.9.0`: Node v18.20.8, npm ci.
- `v0.10.0`: Node v18.20.8, npm ci.
- `v0.10.1`: Node v18.20.8, npm ci.
- `v0.10.2`: Node v18.20.8, npm ci.
- `v0.10.3`: Node v18.20.8, npm ci.
- `v0.11.0`: Node v18.20.8, npm ci.
- `v0.12.0`: Node v18.20.8, npm ci.
- `v0.13.0`: Node v18.20.8, npm ci.
- `v0.13.1`: Node v18.20.8, npm ci.
- `v0.14.0`: Node v20.20.2, npm ci.
- `v0.15.0`: Node v20.20.2, npm ci.
- `v0.15.1`: Node v20.20.2, npm ci.
- `v0.16.0`: Node v20.20.2, npm ci.
- `v0.17.0`: Node v20.20.2, npm ci.
- `v0.18.0`: Node v20.20.2, npm ci.
- `v0.19.0`: Node v20.20.2, npm ci.
- `v0.20.0`: Node v20.20.2, npm ci.
- `v0.21.0`: Node v20.20.2, npm ci.
- `v0.22.0`: Node v24.22.3, npm ci.
- `v0.23.0`: Node v24.22.3, npm ci.
- `v0.24.0`: Node v24.22.3, npm ci.

## Observations on the backfilled values

- Every run passed, and the number of tests matches the table the user gave for each release it held (`v0.15.0` to
  `v0.24.0`). `v0.21.0` gives 354, like the `PR fix arcsize` row of the day before.
- `v0.2.0` to `v0.4.1` use lerna and declare no npm workspaces, so `npm test -w packages/core` fails with
  "No workspaces found". Their tests ran with the same command from the package, `cd packages/core && npm test --
  --coverage`, which is what `-w` does on later versions. The first attempt on `v0.2.0` and `v0.2.1` failed for that
  reason and was run again.
- `v0.13.1` (ts-jest to swc): `StatementsTotal` -178, `FunctionsTotal` -149, `LinesTotal` -379, with no
  corresponding change of the sources. The coverage percentages drop by about one point at that version for this
  reason only.
- `v0.21.0`: `BranchesTotal` +3 219 (+26 %) while the statements, functions and lines totals do not move. The cause was
  not investigated: the `moduleNameMapper` of the jest config and the upgrades of the test dependencies of that release
  are the candidates. The branch percentages before and after `v0.21.0` are therefore not comparable.
- `v0.25.0` to `v0.25.1`: +12 points of statement coverage, from the logs the user gave, not from a re-run (36 new test suites).
- The temporary worktree was removed at the end.
