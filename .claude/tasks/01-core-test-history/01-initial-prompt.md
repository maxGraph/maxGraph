# Core test and coverage history

## Goal

At each release, record the test results and the coverage of `packages/core` in a CSV stored next to the bundle size
history. A new skill writes the row, and the `prepare-release` skill calls it (same model as the bundle size step).

## Working mode

- Work autonomously, do not ask me questions. Every question you would have asked, and the answer you chose, goes to
  `DECISIONS.md` at the repository root. Each change of the coverage configuration (`collectCoverageFrom`, thresholds,
  jest config) between two releases goes there too.
- Local commits on the `save-test-historic` branch, no push. One commit per step, and in step 4 one commit per backfilled
  version.
- Never stage `Prompt.md`, `PROMPT_REVISED.md`, nor the `package-lock.json` change already present in the worktree.
  `DECISIONS.md` is committed with the work.

## Steps

1. **Rename the directory.** Propose a name for `docs/examples-bundle-size/` that covers both tests and bundle size,
   rename it, and update every reference (`prepare-release/SKILL.md`, `docs/README.md`,
   `packages/website/docs/development/release.md`, and anything else a repository-wide grep finds). Update the
   directory `README.md` to describe the new CSV.
2. **Create the CSV** `core-tests.csv`, oldest row first, columns:
   `Date` (YYYY-MM-DD), `Description`, `TestSuites`, `Tests`, then `StatementsCovered`, `StatementsTotal`,
   `BranchesCovered`, `BranchesTotal`, `FunctionsCovered`, `FunctionsTotal`, `LinesCovered`, `LinesTotal`.
   Only the totals of test suites and tests are stored (runs are assumed to pass).
3. **Migrate my table** from `Prompt.md`:
   - keep every row, PR and dev rows included; their unknown cells stay empty;
   - a release is labelled `v<version>` (`v0.25.2`, also for rows I wrote `0.20.0`); a release row gets the date of its
     git tag, which is the reference: fix my dates when they differ (for example v0.17.0 is 2025-04-06, not 10/04);
   - add a row for every release tag missing from my table (v0.18.0, v0.19.0 at least);
   - fill the coverage of v0.25.0, v0.25.1, v0.25.2 and the 0.25.2 dev row from the logs of `Prompt.md`.
4. **Backfill by re-running releases only** (never PR or dev rows), for every release tag from v0.2.0 (first release
   after the first tests, 2022-12-16) to the latest, whose coverage is still empty:
   - **calibration first**: re-run v0.25.0 and compare with my log; if it does not match, stop and write why in
     `DECISIONS.md`;
   - one temporary git worktree outside the IDE project, one tag at a time, removed at the end;
   - always `nvm use` with the Node version of the tag (`.nvmrc` of the tag, or the CI config when there is none), and
     record the version used in `DECISIONS.md`;
   - `npm install` then always `npm test -w packages/core -- --coverage`, whatever scripts the tag has;
   - a version that fails: keep its row with empty cells, note the error in `DECISIONS.md`, move on to the next one.
5. **Write the skill** that runs the coverage and appends the row, following `.claude/skills/pr-bundle-size` for the
   shape, and call it from `prepare-release` (also update `release.md` where it lists what the skill checks).

## Success criteria

- One CSV row per release tag since the first tests, with test counts and coverage, except the failures listed in
  `DECISIONS.md`.
- The v0.25.0 re-run matches my log.
- A grep finds no reference to the old directory path.
- One commit per step and per backfilled version, nothing pushed.
