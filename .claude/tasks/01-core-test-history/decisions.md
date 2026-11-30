# Decisions

Decisions taken without the user while working autonomously on the history of the core tests and coverage, following
[`01-initial-prompt.md`](./01-initial-prompt.md). The measures and what they showed are in
[`backfill-log.md`](./backfill-log.md).

## Step 1: rename the directory

### 1. Name of the directory holding the bundle size and test histories

- **Options**: `docs/release-history/`, `docs/release-metrics/`, `docs/quality-history/`.
- **Choice**: `docs/release-history/`.
- **Why**: it says what the directory holds, measures taken at each release, without naming them, so another kind of
  measure fits without a new rename. `release-metrics` says less about the timeline, and bundle size is not a quality
  measure.
- **Undo**: `git mv docs/release-history <name>`, then replace the path in `docs/README.md`,
  `.claude/skills/prepare-release/SKILL.md`, `.claude/skills/core-test-history/` and
  `packages/website/docs/development/release.md`.

### 2. Structure of the directory README

- **Options**: one README with a section per history; one README per history.
- **Choice**: one README, opened by an index, with the bundle size text moved unchanged under its own section, its
  headings demoted by one level, and a new section for the tests.
- **Why**: the two histories share the directory and the release process, and the bundle size text did not need to
  change.

### 3. Website build not run

- **Options**: run `npm run build -w packages/website` for the change of `release.md`; skip it.
- **Choice**: skipped.
- **Why**: the changes of `release.md` are prose and paths in backticks, without any link or anchor, which is what
  the build checks.
- **Undo**: run the build before the merge.

## Step 3: migrate the table

### 4. The row `22/07/2025 PR fix arcsize - v0.21.0`

- **Options**: treat it as the `v0.21.0` release row; keep it as a PR row and add a separate release row.
- **Choice**: kept as `PR fix arcsize` on 2025-07-22, and a `v0.21.0` row added at the tag date, 2025-07-23.
- **Why**: it was measured the day before the tag, so it was not certain to describe the release. The re-run of
  `v0.21.0` gave the same 354 tests.
- **Undo**: delete the `PR fix arcsize` row of `core-tests.csv`.

### 5. No row for `v0.1.0`

- **Options**: add `v0.1.0` with its coverage; start at the first release after the first tests.
- **Choice**: no row, the history starts with the first tests (2022-12-16), then `v0.2.0`.
- **Why**: `v0.1.0` (2022-11-22) is older than the first tests, it has nothing to measure.

### 6. Descriptions of the non-release rows

- **Options**: keep the text of the table as is; translate and normalize it.
- **Choice**: French translated to English, PR numbers written `PR <n>` without `#` and in front
  (`first tests PR #159` -> `PR 159 first tests`, `port constraints (PR 721)` -> `PR 721 port constraints`), typo
  `EdgetStyleRegistry` fixed, releases written `v<version>`.
- **Why**: the repository is in English, and a uniform prefix makes the PR rows easy to tell apart from the releases.
- **Undo**: the original texts are in the notes the user gave at the start, not kept in this folder.

### 7. Two rows named `PR ajout de tests sur FitPlugin`

- **Options**: keep both with the same description; merge them; tell them apart with a guess.
- **Choice**: both kept, as `PR add tests to FitPlugin`, on 2025-05-26 and 2025-07-28.
- **Why**: nothing in the table says which PR each one is.
- **Undo**: rename them in `core-tests.csv` once the PRs are identified.

### 8. Number of tests measured again on a release that already had one

- **Options**: keep the number of the table; keep the measured one.
- **Choice**: the measured one, with the difference to be noted.
- **Why**: the table might be off, and the measure comes with the coverage of the same run.
- **Outcome**: no difference was found, so it had no effect.

## Step 4: backfill

### 9. Exact Node version of each tag

- **Options**: the latest patch of the major in `.nvmrc`; the patch used at release time, found in the CI logs.
- **Choice**: `nvm install` and `nvm use` with the `.nvmrc` of the tag, so the latest patch of its major.
- **Why**: `.nvmrc` only gives the major, and old CI logs are expired. A patch version does not change the test
  counts. The version used is listed per tag in [`backfill-log.md`](./backfill-log.md).

### 10. Tags without a lockfile (`v0.2.0` to `v0.4.1`)

- **Options**: `npm install`, resolving today's versions within the ranges of `package.json`; skip these tags.
- **Choice**: `npm install`.
- **Why**: their tests passed, and their totals continue those of the next tags. The versions of jest and of its
  transformer may differ from the release ones: noted in the backfill log only, not in the README of the directory.
- **Undo**: empty the coverage cells of these five rows in `core-tests.csv`.

### 11. Tags without npm workspaces (`v0.2.0` to `v0.4.1`, lerna)

- **Options**: `cd packages/core && npm test -- --coverage`; skip these tags, as `npm test -w packages/core` fails.
- **Choice**: the command run from the package.
- **Why**: it is what `-w packages/core` does on the later tags, so the measure is the same. The prompt asked for
  `npm test -w packages/core -- --coverage` everywhere, this is the only deviation.
- **Undo**: same as decision 10, the same five rows.

### 12. Coverage counts of the tags without the `text-summary` reporter (`v0.2.0` to `v0.6.0`)

- **Options**: compute the counts from the `coverage-final.json` written by the default `json` reporter; add
  `--coverageReporters=text-summary` to the command; leave the coverage empty.
- **Choice**: computed from `coverage-final.json`, with the `istanbul-lib-coverage` of the tag.
- **Why**: it keeps the command unchanged, and it is the library the text summary uses, so the counts are the same.
- **Undo**: empty the coverage cells of `v0.2.0` to `v0.6.0`.

### 13. A run with failing tests that still prints its totals

- **Options**: record it; skip it like a run giving no totals.
- **Choice**: record it and note the failures.
- **Why**: the counts stay meaningful, and the note tells the reader.
- **Outcome**: every run passed, so it had no effect.

## Step 5: the skill

### 14. Measure locally or read the CI logs

- **Options**: run the tests locally during the release preparation; read the coverage summary from the logs of the
  `build.yml` workflow, as the bundle sizes are.
- **Choice**: locally.
- **Why**: it is how the whole history was measured, it takes about a minute, and it avoids picking one of the three
  operating systems of the CI matrix.
- **Undo**: change step 2 of `.claude/skills/core-test-history/SKILL.md` to read the log of the run of the release
  snapshot, then pass it to the script with `--log`.

### 15. How `prepare-release` calls the new skill

- **Options**: through the Skill tool, which requires dropping `disable-model-invocation`; by following its
  `SKILL.md`, as `prepare-release` already follows the shared bundle size README.
- **Choice**: `disable-model-invocation: true`, like the other skills of the repository, and a step 11c of
  `prepare-release` that follows `core-test-history/SKILL.md`.
- **Why**: the skill should not trigger on its own, and the user can still run it with `/core-test-history`.
- **Undo**: remove `disable-model-invocation` and call the skill from step 11c.

### 16. Location of the script

- **Options**: next to `SKILL.md`; in `.claude/shared/`.
- **Choice**: `.claude/skills/core-test-history/record-core-tests.py`.
- **Why**: only this skill uses it.

### 17. Date of the release row

- **Options**: the date of the tag, unknown when the release is prepared; the planned release date asked in step 10
  of `prepare-release`.
- **Choice**: the planned release date.
- **Why**: the tag does not exist yet, and the planned date becomes the date of the tag.
- **Undo**: fix the date of the row in `core-tests.csv` when the tag is created on another day.

### 18. What the script does on a wrong input

- **Options**: write the row with a warning; refuse and write nothing.
- **Choice**: it refuses a run with failures, a duplicate description and a date older than the last row.
- **Why**: a wrong row in a history is harder to notice than a missing one.

## After merging `main`

### 19. Step 11c and the development version of `main`

- **Options**: leave step 11c as is; measure after `update-versions.mjs <target>` has set the release version; add a
  sentence to step 11c.
- **Choice**: a sentence in step 11c saying that measuring the snapshot while it carries `0.25.3-dev` is expected.
- **Why**: the development version came with the merge of `main`. The release commit only replaces version strings,
  and no test of `packages/core` reads the version, so the measure is the same before and after it. Without the
  sentence, a reader of the skill would wonder whether the row describes the release.
- **Undo**: remove the sentence from step 11c of `.claude/skills/prepare-release/SKILL.md`.
