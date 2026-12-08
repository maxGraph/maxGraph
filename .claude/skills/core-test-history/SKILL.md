---
name: core-test-history
description: "Run the tests of packages/core with coverage and append the number of test suites, of tests and the coverage counts to the history in docs/release-history/core-tests.csv. Use when preparing a release (the release skill calls it), or when the user asks to record the tests and coverage of the core package."
disable-model-invocation: true
argument-hint: "<v<version>> <YYYY-MM-DD>"
---

# Record the tests and coverage of the core package

Arguments: `$ARGUMENTS`, the description of the row (`v<version>` for a release) and its date (the release date,
which is the date of the tag). Ask for any missing one.

Read the "Tests and coverage of the core package" section of
[`docs/release-history/README.md`](../../../docs/release-history/README.md) first: it defines the columns.

## 1. Check the tree to measure

The row must describe the released code, so the tests run on the commit being released, with nothing else in the
tree that changes the code or the tests:

- `git status --short`: only files outside `packages/core` may be modified, such as `CHANGELOG.md` or the other files
  of `docs/release-history` during a release preparation. Stop and report otherwise.
- Node: the version of `.nvmrc`. Run `nvm use` in the same command as the tests, the shell does not keep it.
- Dependencies: installed from the current `package-lock.json`. When unsure, for instance after a pull that changed
  the lockfile, ask the user before running `npm ci`: it is heavy, and the IDE re-indexes `node_modules`.

## 2. Run the tests and append the row

From the root of the repository:

```bash
source ~/.nvm/nvm.sh && nvm use && \
  python3 .claude/skills/core-test-history/record-core-tests.py --description v<version> --date <YYYY-MM-DD>
```

The script runs `npm test -w packages/core -- --coverage` (about a minute), reads the totals and the coverage
summary, appends the row and prints it. It writes nothing, and exits with an error, when:

- the tests fail, or a summary line is missing: report the error and the log path it prints, do not record a
  partial row;
- a row with the same description exists: the version is already recorded, report it. When its release is prepared
  again, because pull requests were merged after its preparation, add `--replace`: the row is measured again and
  replaces the existing one, which must be the last row of the file;
- the date is older than the last row: the history is sorted oldest first, check the date with the user;
- the file changed while the tests ran: the edit is kept, run the command again with the `--log` it prints.

Add `--log <file>` to read the output of a run already made, instead of running the tests again, and `--dry-run` to
print the row without writing it. Nothing ties a log to the code it measured: use `--log` only with a run made on the
current tree, after the checks of step 1, never with a log taken before a pull or on another branch.

## 3. Compare with the previous release

Show the new row next to the previous release row (the last row before the new one whose description starts with
`v`), with the difference of each value and the coverage percentages (covered / total). Point out a decrease of the
number of tests, or a coverage percentage losing more than one point: it may be intended, but it deserves a sentence
in the report.
When the jest configuration of `packages/core` changed since the previous release, say so, since it can move the
totals by itself.

Leave the CSV change uncommitted: during a release preparation, the release skill commits it in the
`chore(release): prepare version <version>` pull request.
