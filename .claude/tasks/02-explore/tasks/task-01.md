# Task: Make the type-aware scan cover the test files

## Problem
The scan config `nullish-scan.eslint.config.mjs` gives 107 fatal parsing errors on `packages/core/__tests__`: the TypeScript project service does not pick `packages/core/tsconfig.test.json`. The scan is the safety net of every folder PR and of the characterization tests, so it must analyse the tests too.

## Proposed Solution
Make the scan config resolve the test files with the test tsconfig, keeping the sources and the stories working.

## Dependencies
- None (can start immediately).

## Context
- Key file: `.claude/tasks/02-explore/nullish-scan.eslint.config.mjs`.
- Test project: `packages/core/tsconfig.test.json`.
- The scan runs with `--no-inline-config -f json`, about 26 s on the core sources (`../explore.md` section 2).

## Success Criteria
- The scan of `packages/core/__tests__` reports no fatal error.
- The scan of `packages/core/src` gives the same findings as before the change (compare with a JSON saved first).
