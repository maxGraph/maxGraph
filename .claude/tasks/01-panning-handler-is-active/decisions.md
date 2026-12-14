# Decisions taken without the user, issue 1297

## 1. CHANGELOG entry

- **Question**: does the fix need a CHANGELOG entry?
- **Options**: no entry (plain fix); an entry under behaviour changes.
- **Choice**: no entry. `allowAutoPanning` defaults to `false`, so only applications that explicitly enabled it see a
  difference, and what they get is the behaviour they asked for and that mxGraph has. Nobody has to adapt their code.
- **Undo**: add a line to the Unreleased section of `CHANGELOG.md`.

## 2. Test scope

- **Question**: test only `isActive()`, as the issue proposes, or also the symptom in `scrollPointToVisible`?
- **Options**: `isActive()` only; `isActive()` plus `scrollPointToVisible`.
- **Choice**: both, in `PanningHandler.test.ts`. The user-visible bug is the missing auto panning, so a test pinning
  the caller guards against a future change that would break the branch in another way. The `panTo` of the
  `PanningManager` is mocked, since the real one only translates the view, which is not what is under test.
- **Undo**: drop the `auto panning in scrollPointToVisible` describe block.

## 3. Local review, cycle 1

- **Question**: act on the findings of the tests lens? Correctness and docs lenses found nothing, and the docs lens
  agreed with decision 1.
- **Choice**: fixed the Minor (no test showed that a pinch gesture blocks auto panning in `scrollPointToVisible`) with
  a `test.each` over panning and pinching. Declined the Nit asking to assert that the test container has no
  scrollbars: the helper comment names the assumption, and asserting it would test `hasScrollbars` rather than the fix.
- **Undo**: add `expect(hasScrollbars(graph.container)).toBe(false)` to `createGraphWithPanningHandler`.

Cycle 2, tests lens on that commit only: no finding. Two nits noted as needing no action.

## 4. Pull request title

- **Question**: which title for the pull request (no validation asked in this mode)?
- **Choice**: `fix(PanningHandler): detect the end of a pinch in isActive`, the subject of the first commit, so that the
  squash subject and the PR title agree.
- **Undo**: `gh pr edit <N> --title "..."`.
