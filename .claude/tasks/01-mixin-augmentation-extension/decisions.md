# Decisions taken without the user (issue 1182)

## 1. Which regression guard to add

- **Question**: the issue proposes two complementary guards, a type check of the sources under `nodenext` and a new
  consumer package checking the published declarations. Which ones go into this pull request?
- **Options**: (a) the source check only; (b) the consumer package only; (c) both.
- **Choice**: (a), a `check:types-nodenext` script in `packages/core` run by `build.yml` next to `test-check`.
- **Why**: it needs no new dependency nor build, names the offending line with the correction, and is the smallest
  change that would have caught this bug. The consumer package is a new workspace with its own TypeScript version and
  maintenance cost: better as a separate, reviewable change.
- **Undo**: drop the script and the workflow step; to get (c), open a follow-up adding the consumer package.

## 2. The script runs tsc with command line flags rather than a dedicated tsconfig file

- **Question**: express the `nodenext` check as flags on the existing `tsconfig.json`, or as a new
  `tsconfig.nodenext.json` extending it?
- **Choice**: flags, `tsc --noEmit --module nodenext --moduleResolution nodenext`.
- **Why**: one line in `package.json`, nothing to keep in sync, and it checks exactly the configuration used for the
  build except for the resolution mode.
- **Undo**: replace the script by `tsc --noEmit -p tsconfig.nodenext.json`.

## 3. No CHANGELOG entry

- **Question**: does this fix need a CHANGELOG entry?
- **Choice**: no.
- **Why**: plain fix, users have nothing to adapt: the types now work under `node16` and `nodenext`, and other
  resolution modes are unchanged.
- **Undo**: add a line under the Unreleased section.

## 4. Pull request title

- **Question**: which title for the pull request (no validation asked in this autonomous mode)?
- **Choice**: `fix(typescript): resolve the mixin augmentations under nodenext`, the subject of the fix commit, so the
  squash subject and the title match without a choice to make at merge time.
- **Undo**: `gh pr edit <N> --title "<new title>"`.

## 5. Decline the CONTRIBUTING.md remark of the docs review lens

- **Question**: add `check:types-nodenext` to the "Code quality" block of `CONTRIBUTING.md`?
- **Choice**: no.
- **Why**: that block lists only lint and the circular dependency check; it already omits `test-check` and
  `check:npm-package`, so it is not meant to mirror CI. Adding one type check there would make it inconsistent.
- **Undo**: add the line in a follow-up commit.
