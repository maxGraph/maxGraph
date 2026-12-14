# Decisions taken without the user

Context: PR #1368, enable `unicorn/no-static-only-class` everywhere. The user asked to check the PR status, act autonomously, and run a local review.

## 1. Review mode

- **Question**: single-pass review (11 changed lines, comments and config only) or lens agents?
- **Options**: single-pass; lenses.
- **Choice**: three lenses (correctness, architecture, docs), no security and tests lens.
- **Why**: this session wrote the change, so the review skill forbids single-pass. No logic and no attack surface, so the security and tests lenses would only add cost.

## 2. Name the tracking issue in the disable comments

- **Question**: apply the architecture lens nit asking to name the follow-up issue in the 8 disable comments?
- **Options**: keep the generic reason; add `#1367`.
- **Choice**: reason changed to `public API, to be migrated progressively in issue #1367`.
- **Why**: a reader landing on the comment finds the plan without searching. Code comments are not commit messages, so the rule against issue references in commits does not apply.
- **Undo**: revert the commit `refactor: name the tracking issue in the static class exclusions`.

## 3. Review findings not applied

- **Autofix only guarded by the comments** (architecture, minor): kept as is. ESLint has no per-rule "report but do not fix" switch, `--fix-type` would disable other fixers, and a config `off` block would move the exclusion away from the class. The inline directive already removes the report before the fix pass.
- **Note in the core block that unicorn is declared globally** (architecture, nit): skipped, flat config merging makes it work and the plugin line is 80 lines above.
- **Attribution model mismatch** (docs, nit): rejected, the session attribution names Claude Opus 5.5, which is what the commit carries.

## 4. CodeRabbit asks to prevent the autofix on exported classes

- **Question**: implement a guard (local plugin wrapping the rule without its fixer) or decline?
- **Options**: wrapper plugin in `eslint.config.mjs`; `--fix-type` in `lint:fix`; decline with an explanation.
- **Choice**: decline. Drafts written, not posted: a description section in `PR_DESCRIPTION.md` and a thread reply in `COMMENT.md`.
- **Why**: existing classes are protected by the directives; a new class is unreleased so its rewrite breaks no consumer; `--fix-type` would disable other fixers; a wrapper is custom code for little value. Public texts are left for the user to validate.

## 5. macOS build cancelled

- **Question**: rerun the macOS job or treat it as the known runner shortage?
- **Choice**: no rerun, cancelled at 15 min with an empty runner name, same pattern as previous PRs.
