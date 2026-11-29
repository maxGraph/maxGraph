# Task: Create the umbrella issue of the modernisation

## Problem
The work spans dozens of PRs and several releases. Without a tracking issue, the PRs, the bug issues and the remaining counts per folder have no common place.

## Proposed Solution
One Task issue (not Epic, decided), drafted in `ISSUE_UMBRELLA.md`, with the goal, the inventory per package, the folder split, the waiting PRs, the success criteria and the link to the coding rule.

## Dependencies
- None (can start immediately).

## Context
- Template: `.github/ISSUE_TEMPLATE/03-technical-request.md`, its sections in order.
- Metadata: Issue Type `Task`, milestone `0.26.0`, no label, no prefix (`.claude/rules/git/issue-labels.md`).
- Inventory and folder split: `../explore.md` sections 2 and 8; the earlier `for...of` and default parameter work belongs to the same modernisation.
- Links pinned to a commit already pushed (`permalinks` rule).

## Success Criteria
- The draft is reviewed by the user, the exact title validated with `repr()` before `gh issue create`.
- The issue exists with type Task and milestone 0.26.0; the title read back matches.
- The draft file is deleted.
