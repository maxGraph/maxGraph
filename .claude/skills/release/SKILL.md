---
name: release
description: "Run a maxGraph release through its three phases, detecting which one the release is in: prepare it in a pull request (version, milestone, release notes, CHANGELOG entry, bundle size and test histories, size budgets of the examples), launch the Release workflow once that pull request is merged and follow the npm publication and the draft GitHub release, then finalize the GitHub release notes and its announcement. Use when the user asks to prepare, publish or finalize a release, or to write its release notes or its CHANGELOG entry."
disable-model-invocation: true
argument-hint: "[target-version]"
---

# Release

Follow the release how-to (`packages/website/docs/development/release.md`), which describes the three phases of a
release. Each run of the skill finds where the release stands ([step 0](#0-find-where-the-release-stands)) and does the
next phase:

- **Preparation**: it collects the information of the release
  ([part 1](preparation-collect.md#preparation-part-1-collect-the-information)), writes the `CHANGELOG.md` entry, the
  bundle size history, the core test history, the size budgets and the top section of the GitHub release body,
  everything **before** `## Resources`, then commits them on a branch and opens the preparation pull request
  ([part 2](preparation-write.md#preparation-part-2-write-the-release-content-and-open-the-pull-request));
- **Publication**: once that pull request is merged, it checks that every pull request of the release has a label, then
  launches the `Release` workflow, which creates the release commit, the tag and the development commit, and follows it
  and the workflows started by the tag
  ([Publication](publication.md#publication-launch-the-release-workflow));
- **Finalization**: once the draft GitHub release exists, it updates it, publishes it with its announcement after the
  user's OK, then names and pins the announcement
  ([Finalization](finalization.md#finalization-finalize-the-github-release)).

The release notes are written **before** the release procedure starts: the one-line summary of the `CHANGELOG.md`
entry is derived from them.

## Files of the skill

Read the file of the phase found in [step 0](#0-find-where-the-release-stands), and only that one:

- [`preparation-collect.md`](preparation-collect.md): part 1 of the preparation, collect the information (steps 1 to 6);
- [`preparation-write.md`](preparation-write.md): part 2 of the preparation, write the release content and open the
  pull request (steps 7 to 11d). Read it once part 1 is done;
- [`publication.md`](publication.md): launch the `Release` workflow and follow it;
- [`finalization.md`](finalization.md): update the draft GitHub release, then its announcement (steps 12 and 13).

## Core rules

- **Never invent** a PR/issue number or a feature that is not backed by a commit. If unsure, leave a
  `TODO` marker rather than guessing.
- **Show code examples when the change affects how users write code** (new/renamed/moved API, a new
  helper, a migration). Prefer a **before/after** pair in fenced ` ```ts ` blocks. The code must be
  **real**: read the actual signatures/exports from the source (e.g. `packages/core/src/`) rather than
  guessing. Use concrete, recognizable cases (e.g. the `EntityRelation` edge style) plus one more when
  it clarifies the pattern. Skip examples for purely internal or non-API changes.
- **Read the linked PR, not just the commit**, for every documented highlight and breaking change. The
  commit message is a summary; the PR body usually carries the context, rationale, code examples and
  screenshots worth reusing. Fetch it with `gh pr view <NNNN> --json title,body,url` and reuse relevant
  material as-is (including image/attachment URLs). This is still bound by the never-invent rule: use
  only what the PR actually states.
  - **Reconcile PR content with later commits.** A PR describes the state when it was authored; a
    following commit may have changed it. Verify API names, signatures and suggested usage against the
    current source before reusing them. Example: PR #1050 suggested read-only access via
    `.imageBundles`, which commit #1052 later made private, so `getImageFromBundles()` is the correct
    call to document.
- **Split the breaking changes by audience**, in the `CHANGELOG.md` entry and in the release notes: first those
  that concern every user, then those that only concern TypeScript users (type-only changes, such as a narrowed
  return type, and the minimum supported TypeScript version). In `CHANGELOG.md`, the second group is introduced by
  the label `**Breaking Changes for TypeScript users**:`, placed after the `**Breaking Changes**:` list. In the
  release notes, it is a `### For TypeScript users` sub-section of `## Breaking changes`. Drop the group when it is
  empty.
- **Never pass template placeholder prose through to the output.** The template lines
  `⚡ **This new version improves ...** ⚡`, `_If appropriate, briefly explain the contents..._` and the
  `**TODO: ...**` lines are prompts, not content: replace them with real content or drop the paragraph.
- **Drop the template prompts about screenshots and examples**: the
  `**Add screenshots, animations or videos to make your description more user-friendly!**` line and the `_Note_: use
  release 0.5.0 and release 0.6.0 as examples` line of the Highlights are removed, not kept as a TODO. Insert the
  images and videos the user chose among those of the PRs and their issues (see
  [step 4b](preparation-collect.md#4b-media-of-the-highlights-validate-with-the-user-first)), and leave none as a placeholder. The one-line
  summary is drafted by the skill, not left blank.
- **Never delete `## Resources` or anything after it** in the draft (see [step 12](finalization.md#12-update-the-draft)).
  That content is auto-generated (`generateReleaseNotes: true`) and cannot be regenerated.
- **An empty commit filter result is a valid outcome.** The `git log ... | grep` lookups of part 1 exit with
  code 1 when the release contains no commit of that type. Read it as "no such commits": drop the corresponding
  section and move on, instead of retrying with looser patterns.
- **Do NOT hard-wrap the release notes prose.** GitHub release notes render a single newline as a visible line
  break, so a wrapped paragraph shows mid-sentence breaks in the published notes. Keep each paragraph and each
  list item on a single line, however long. (Code fences and Markdown tables are naturally multi-line and
  unaffected.) This applies to the release notes only, not to `CHANGELOG.md`.
- **Ask every decision through menus, with the `AskUserQuestion` tool**, never as a list the user has to answer in
  free text. It renders as a menu in every terminal, not only in an IDE.
  - Selections (highlights, fixes, media, documentation candidates, issues to add to or move out of a milestone) use
    `multiSelect: true`, one option per candidate: the PR or issue number and a short title in the label, what it
    would bring to the release notes in the description. A question holds at most 4 options and a call at most 4
    questions, so split a longer list into several questions grouped by theme, and into several calls when needed.
  - Single choices (the version, the one-line summary, the release date, adding all the closed issues found to the
    milestone) are single-select questions, with the proposal first and marked `(Recommended)`.
  - When "none" is a valid answer (the bug fixes, the media, the documentation candidates, the milestone changes),
    make `None` the **first option** of each question, so that the user has something to tick. The menu
    itself warns that not every question was answered when a multi-select question is submitted empty, and the skill
    cannot turn that warning off. This leaves 3 candidates per question. A question submitted empty all the same
    means "none": take it as is, without asking again.
  - Fall back to a numbered text list only when the tool is not available.
- **Run the independent collection tasks in parallel.** Most of part 1 reads data that no other read depends on:
  issue several tool calls in the same message, or run shell commands as background jobs ending with `wait`, instead
  of one after the other. For instance:
  - the commit lookups of steps 2, 3, 4 and 6 (breaking changes, `@deprecated` tags, features, fixes, documentation);
  - the `gh pr view` of every candidate PR;
  - the CI logs of the two repositories in step 5, and within the integration run, its three jobs;
  - the media of every PR and closed issue in step 4b.

  Keep sequential what depends on a previous result (the job ids before their logs, the closed issues before their
  media) and every question to the user: a validation can change what the next step collects.
- **Commit the repository changes on a preparation branch, never on `main`.** The `CHANGELOG.md` entry, the new rows
  of the bundle size history and of the core test history, and the tightened size budgets of the examples go into the
  `chore(release): prepare version <version>` pull request. The version itself is left alone: the `Release` workflow
  sets it.
- **Never make the release commit, the tag or the development commit yourself**, and never push to `main`: the
  `Release` workflow does it.

## 0. Find where the release stands

Run `git fetch --tags origin main`, then take the first case that matches:

1. **A preparation pull request is open**:
   `gh pr list -R maxGraph/maxGraph --state open --search 'in:title "chore(release): prepare version"' --json number,title,url`.
   For each one, check that it is still up to date: the line starting with `Release snapshot: ` anywhere in its
   description (`gh pr view <N> -R maxGraph/maxGraph --json body -q .body`) must give the full SHA of `origin/main`,
   `git rev-parse origin/main`. When it does, report the pull request and stop: it must be reviewed and squash merged
   first, or closed if it is abandoned. Otherwise `main` moved past the snapshot the pull request was measured on,
   even if the branch was later rebased on `main` or merged with it, so its release notes and histories describe older
   code: say it must not be merged, and offer to close it with a comment saying why and to delete its branch, locally
   and on `origin`, so that the next preparation can create it again. Then run step 0 again: with the pull request
   closed, another case applies. A description without that line comes from an older version of the skill: treat the
   pull request as out of date and ask the user.
2. **`packages/core/package.json` of `origin/main` carries a released version**, without the `-dev` suffix: a run of
   the `Release` workflow stopped after the release commit or after the tag. Go to
   [Publication](publication.md#publication-launch-the-release-workflow) with that version, to launch it again: it
   resumes where the previous run stopped.
3. **The head of `origin/main` is a preparation commit**, its subject starting with
   `chore(release): prepare version <version>`, and the tag `v<version>` does not exist: the preparation is merged.
   Go to [Publication](publication.md#publication-launch-the-release-workflow) with that version.
4. **The topmost version section of `CHANGELOG.md` on `origin/main`, the `## <version>` right below `## Unreleased`,
   has no tag** (`git rev-parse -q --verify v<version>` fails): a preparation was merged, then other pull requests,
   so the release must be **prepared again**. Go to [step 1](preparation-collect.md#1-determine-the-versions) with
   that version as the proposed target: the merged pull requests may call for another one, a minor instead of a
   patch for instance. Part 2 then updates the entries of the version prepared first rather than adding a second
   set, see steps 10, 11 and 11c.
5. **The latest tag, `git describe --tags --abbrev=0 origin/main`, has no GitHub release yet**
   (`gh release view <tag>` fails): the `Create GitHub release` workflow started by the tag is still running, or
   failed. Find its run (`gh run list -R maxGraph/maxGraph --workflow create-github-release.yml --limit 5`), report
   it and stop.
6. **The GitHub release of the latest tag is still a draft** (`gh release view <tag> --json isDraft -q .isDraft`
   returns `true`): the tag is the version being released. It is the target, the previous version is the tag before
   it (`git describe --tags --abbrev=0 <tag>^`), and the commit range is `v<previous>..v<target>`. Go to
   [Finalization](finalization.md#finalization-finalize-the-github-release).
7. **The GitHub release of the latest tag is published**, and the user asks about its announcement, or the title of its
   discussion is not `✨ Announcing maxGraph <version> 🎉`: go to [step 13](finalization.md#13-announcement). Take the
   discussion number at the end of `gh api repos/maxGraph/maxGraph/releases/tags/<tag> -q .discussion_url`
   (empty: the release has no announcement, [step 13](finalization.md#13-announcement) offers to create it), then read
   the title:
   `gh api graphql -f query='{repository(owner:"maxGraph",name:"maxGraph"){discussion(number:<N>){title}}}' -q .data.repository.discussion.title`.
8. **Otherwise**, a new release starts: go on with [step 1](preparation-collect.md#1-determine-the-versions).

## Success criteria

- No `TODO` or template placeholder left, including the prompts about screenshots and examples.
- The one-line summary is drafted, approved by the user, and identical in the release notes and `CHANGELOG.md`.
- Each documented feature links to a real `#PR`.
- Only the media the user chose are in the release notes, and the final report gives the media assessment of every
  highlight and selected fix, including those without any.
- Every breaking change of the range has a `CHANGELOG.md` entry, split by audience, or the entry states
  `**Breaking Changes**: none.`
- Every `**Behavior Changes**:` and `**Other Changes**:` entry of the `CHANGELOG.md` section has its paragraph in the
  section of the same name of the release notes, not a link to `CHANGELOG.md`.
- The user chose whether to keep the bundle size paragraph. When kept, it contains the mandatory note block verbatim,
  and both tables match the CSV files.
- Both CSV files have a `<target>` row, and every value needing an explanation has a note in the README.
- `core-tests.csv` has a `v<target>` row measured on the release snapshot, with all the tests passing.
- No example budget is above its size rounded up to the next kB.
- The Documentation paragraph, when present, only holds changes the user validated, each linking to its
  published page and its `#PR`.
- The `CHANGELOG.md`, CSV and budget changes are committed on the preparation branch only, and the pull request is
  titled `chore(release): prepare version <target>`.
- The skill never makes the release commit, the tag or the development commit, and never pushes to `main`.
- The milestone changes applied are only those the user ticked, and their result is read from the milestone counters.
  The milestone of the release is closed only when they show no open issue.
- The preparation pull request has the `chore` label, and its description is only the `Release snapshot:` line.
- Before the `Release` workflow is launched, every pull request of the release has at least one label, or the user chose
  to leave it without any.
- The release is published only after the user's OK, with a discussion in the `Announces` category, titled
  `✨ Announcing maxGraph <version> 🎉`.
- The `## Resources` section and everything after it is preserved unchanged in the draft, except the `TODO` line
  asking to validate the milestone URL, removed once the link is checked.
- The release date on the draft's first line is preserved (never overwritten by the placeholder).
