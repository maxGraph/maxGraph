# Decisions taken autonomously on PR 1401

## 1. What tells a contributor that an issue is ready?

- **Options**: (a) no `triage` label; (b) an Issue Type and no `triage` label.
- **Choice**: (b).
- **Why**: the label alone is not reliable. Issue 1388 was opened without a template label and never reviewed, and
  issues 1227 and 1230 have an Issue Type while still in triage. Of the 86 open issues on 2026-12-29, 59 pass the test.
- **Consequence**: issues 2 and 180, labelled `question`, have no Issue Type and so count as not ready, although 180
  is also labelled `help wanted`.
- **Undo**: revert the commit that requires an Issue Type.

## 2. Keep the firm wording "Pull Requests for it are not accepted"?

- **Options**: keep it, or soften it to "may be closed".
- **Choice**: keep it.
- **Why**: it was flagged twice before this run and no change was requested, and no review objected to it.
- **Undo**: edit step 2 of "Before You Start" in `CONTRIBUTING.md`.
