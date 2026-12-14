# Decisions taken without the user

Task: drop the `passive` option feature detection of `InternalEvent`, review, open the pull request, handle its comments.

## 1. Label of the pull request

- **Question**: which labels for the pull request?
- **Options**: `refactor` alone; `refactor` + `skip-changelog`; `chore`.
- **Choice**: `refactor` alone.
- **Why**: the recent internal refactorings (#1351) carry only `refactor`. No changelog entry is planned anyway, since the change is internal with no behaviour change, so `skip-changelog` adds nothing.
- **Undo**: `gh pr edit <N> --add-label skip-changelog` or `--remove-label refactor`.

## 2. Branch name

- **Question**: rename `internalEvent-simplify-supportsPassive` to the `type/description` form before pushing?
- **Options**: keep it; rename to `refactor/drop_passive_listener_detection`.
- **Choice**: keep it.
- **Why**: the branch is the one of this worktree, created by the user; renaming it would desynchronize the worktree tooling, and the name is never part of what lands on `main` (squash merge).
- **Undo**: nothing to undo once merged; before that, rename and push under a new name, then reopen the pull request.

## 3. Review remarks kept as is

- **Question**: apply every remark of the local review (four lenses: correctness, tests, docs, architecture)?
- **Options**: apply all; apply those that make a claim more accurate and keep the rest.
- **Choice**: applied the comment and description precision (targets of the default passive, Safari for touch, Safari 13.1 for optional chaining), the `test.each` over several event names and the honest name of the `preventDefault` test. Kept the `mxListenerList` tracking test, which the tests lens called a harmless addition that does not guard the change.
- **Why**: `InternalEvent` had no test at all, and that one is the only coverage of `removeListener`, cheap and not coupled to the change.
- **Undo**: delete the `tracks the listener so that it can be removed` test.
