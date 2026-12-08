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

- **Preparation**: it collects the information of the release ([part 1](#preparation-part-1-collect-the-information)), writes the `CHANGELOG.md` entry, the
  bundle size history, the core test history, the size budgets and the top section of the GitHub release body,
  everything **before** `## Resources`, then commits them on a branch and opens the preparation pull request
  ([part 2](#preparation-part-2-write-the-release-content-and-open-the-pull-request));
- **Publication**: once that pull request is merged, it launches the `Release` workflow, which creates the release
  commit, the tag and the development commit, and follows it and the workflows started by the tag
  ([Publication](#publication-launch-the-release-workflow));
- **Finalization**: once the draft GitHub release exists, it updates it, then names and pins its announcement
  ([Finalization](#finalization-finalize-the-github-release)).

The release notes are written **before** the release procedure starts: the one-line summary of the `CHANGELOG.md`
entry is derived from them.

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
  [step 4b](#4b-media-of-the-highlights-validate-with-the-user-first)), and leave none as a placeholder. The one-line
  summary is drafted by the skill, not left blank.
- **Never delete `## Resources` or anything after it** in the draft (see [step 12](#12-update-the-draft)).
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
  - Selections (highlights, fixes, media, documentation candidates, issues of a later milestone) use
    `multiSelect: true`, one option per candidate: the PR or issue number and a short title in the label, what it
    would bring to the release notes in the description. A question holds at most 4 options and a call at most 4
    questions, so split a longer list into several questions grouped by theme, and into several calls when needed.
  - Single choices (the version, the one-line summary, the release date) are single-select questions, with the
    proposal first and marked `(Recommended)`.
  - When "none" is a valid answer (the bug fixes, the media, the documentation candidates, the issues of a later
    milestone), make `None` the **first option** of each question, so that the user has something to tick. The menu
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

## Preparation, part 1: collect the information

### 0. Find where the release stands

Run `git fetch --tags origin main`, then take the first case that matches:

1. **A preparation pull request is open**:
   `gh pr list -R maxGraph/maxGraph --state open --search 'in:title "chore(release): prepare version"' --json number,title,url`.
   Report it and stop: it must be reviewed and squash merged first, or closed if it is abandoned.
2. **`packages/core/package.json` of `origin/main` carries a released version**, without the `-dev` suffix: a run of
   the `Release` workflow stopped after the release commit. Go to [Publication](#publication-launch-the-release-workflow) with that version, to launch it
   again: it resumes where the previous run stopped.
3. **The head of `origin/main` is a preparation commit**, its subject starting with
   `chore(release): prepare version <version>`, and the tag `v<version>` does not exist: the preparation is merged.
   Go to [Publication](#publication-launch-the-release-workflow) with that version.
4. **The latest tag, `git describe --tags --abbrev=0 origin/main`, has no GitHub release yet**
   (`gh release view <tag>` fails): the `Create GitHub release` workflow started by the tag is still running, or
   failed. Find its run (`gh run list -R maxGraph/maxGraph --workflow create-github-release.yml --limit 5`), report
   it and stop.
5. **The GitHub release of the latest tag is still a draft** (`gh release view <tag> --json isDraft -q .isDraft`
   returns `true`): the tag is the version being released. It is the target, the previous version is the tag before
   it (`git describe --tags --abbrev=0 <tag>^`), and the commit range is `v<previous>..v<target>`. Go to
   [Finalization](#finalization-finalize-the-github-release).
6. **The GitHub release of the latest tag is published**, and the user asks about its announcement, or the title of its
   discussion (`gh api repos/maxGraph/maxGraph/releases/tags/<tag> -q .discussion_url`) is not
   `✨ Announcing maxGraph <version> 🎉`: go to [step 13](#13-announcement).
7. **Otherwise**, a new release starts: go on with [step 1](#1-determine-the-versions).

### 1. Determine the versions

The project follows [semver](https://semver.org/) and uses conventional commits, so the commit history
tells which version comes next. Compute it, then ask the user to confirm (see the "Preparation" section
of `packages/website/docs/development/release.md`).

- **Release branch**: releases are done from `main`, and the skill may run from another branch (the one carrying
  a change to the skill, for instance). Always work on `origin/main`, never on `HEAD`: run
  `git fetch --tags origin main` first. All the commands of this skill use `origin/main`. The files are written on
  a preparation branch created from it, see [part 2](#preparation-part-2-write-the-release-content-and-open-the-pull-request).
- **Release snapshot**: record the SHA part 1 works on, `git rev-parse origin/main`, and report it. The pauses of
  part 1 can last long enough for a pull request to be merged, so part 2 checks that `origin/main` is still at that
  SHA.
- **Previous version**: known twice, and both must agree (see
  [ADR 0004](../../../docs/adr/0004-give-main-a-development-version.md)):
  - from the development version carried by `origin/main`, the next patch of the latest release with the `-dev`
    suffix: the command below prints `0.25.2` for `0.25.3-dev`;
  - from the latest tag reachable from `origin/main`, `v0.25.2`.

  ```bash
  DEV_VERSION=$(git show origin/main:packages/core/package.json | node -p "JSON.parse(require('fs').readFileSync(0, 'utf8')).version")
  node scripts/versions.mjs previous-release "$DEV_VERSION"
  git describe --tags --abbrev=0 origin/main
  ```


  Compare the printed release with the tag without its `v` prefix. When they are equal, that is the previous version:
  go on. When any of the three commands fails (for instance, the version of `origin/main` is not a development
  version, or no tag is reachable) or the two values differ, **stop** and report both values: the development version
  was not set after the previous release, or was changed by hand. Do not go on with either value until the user
  explains the difference.
- **Commit range**: `v<previous>..origin/main`.
- **Bump type**, from the commits of the range:
  - breaking change: a `!` after the type or scope (`type!:`, `type(scope)!:`), or a
    `BREAKING CHANGE:` footer (same lookups as [step 2](#2-breaking-changes-and-deprecations));
  - feature: a `feat` commit (same lookup as [step 3](#3-features-validate-with-the-user-first));
  - anything else (fixes, refactoring, documentation, dependencies...) is a patch.
- **Target version**: until the first major version (`0.x.y`), bump the **minor** version when the
  range contains a feature or a breaking change, otherwise bump the **patch** version. From `1.0.0`
  on, a breaking change bumps the **major** version, a feature the **minor**, anything else the
  **patch**.
- **Ask the user**, citing what drove the decision, e.g. "The previous version was 0.24.0. The release
  contains 2 breaking changes and 4 features, so it is a minor update: I propose to release version
  0.25.0." Use the version the user answers, even if it differs from the proposal.
- If the user passed a target version as argument and it differs from the computed one, show both and
  ask which one to use.
- An empty range means there is nothing to release: say so and stop.

#### Pause: milestone management

Once the version is confirmed, **stop** before collecting anything else: the maintainer manages the milestone of the
release with the version known (see the "Milestone management" section of the release how-to). Help with read-only
checks, and never change a milestone or an issue yourself, with one exception: create the milestone of the next minor
version when it is missing (see below).

```bash
# milestones still open: is there one named after <target>, or one to rename?
gh api 'repos/maxGraph/maxGraph/milestones?state=open' -q '.[] | "\(.title)\topen=\(.open_issues)\tclosed=\(.closed_issues)\t\(.html_url)"'
# issues still open in the milestone of the release
gh issue list -R maxGraph/maxGraph --milestone "<target>" --state open --json number,title
# issues closed as completed since the previous release, without milestone, questions excluded: count and 3 latest
gh issue list -R maxGraph/maxGraph --search "is:issue is:closed reason:completed no:milestone -label:question closed:>=<date of the previous release>" --limit 1000 --json number,title,closedAt -q 'sort_by(.closedAt) | reverse | length as $n | "count=\($n)", (.[:3][] | "#\(.number)\t\(.closedAt[:10])\t\(.title)")'
```

The date of the previous release is `gh release view v<previous> --json publishedAt -q '.publishedAt[:10]'`. Issues
labelled `question` are excluded: they are answered rather than implemented, so they never belong to a milestone.
Report the number of issues found and list the 3 most recently closed, saying how many others there are when there are
more. An empty list is a valid outcome, and the expected one when the milestones were kept up to date.

**Closed issues in the milestone of a later version.** An issue closed in the milestone of a version after
`<target>`, such as `0.26.0` for a target `0.25.0`, was most likely done for this release, and its milestone not
updated. List the milestones of later versions holding closed issues, closed milestones included, then their closed
issues:

```bash
gh api 'repos/maxGraph/maxGraph/milestones?state=all&per_page=100' -q '.[] | select(.title | test("^[0-9]+\\.[0-9]+\\.[0-9]+$")) | select((.title | split(".") | map(tonumber)) > ("<target>" | split(".") | map(tonumber))) | select(.closed_issues > 0) | "\(.title)\t\(.state)\tclosed=\(.closed_issues)\t\(.html_url)"'
# for each milestone listed; --milestone only finds the open milestones, the search finds all of them
gh issue list -R maxGraph/maxGraph --search 'milestone:"<later version>" is:closed' --limit 1000 --json number,title,closedAt,stateReason -q '.[] | "#\(.number)\t\(.closedAt[:10])\t\(.stateReason)\t\(.title)"'
```

When issues are found, list them all with their close reason and **ask the maintainer what to do** with each one:
move it to the milestone of `<target>`, keep it where it is, or remove its milestone. Never move it yourself. Nothing
listed is the expected outcome.

The open issues of the release move to the milestone of the next minor version: `0.27.0` for a target `0.26.0`, and
`0.26.0` for a target `0.25.1`. That milestone must exist so the issues can move to it, and so the work planned after
the release has somewhere to go. Look it up among all the milestones, closed ones included, since a title can only be
used once, and create it when it is missing:

```bash
gh api 'repos/maxGraph/maxGraph/milestones?state=all&per_page=100' -q '.[] | select(.title == "<next minor>") | "\(.title)\t\(.state)\t\(.html_url)"'
# only when the lookup prints nothing, after running gh-sync-with-git from the repository if available
gh api -X POST repos/maxGraph/maxGraph/milestones -f title='<next minor>' -q '.html_url'
```

Report the findings: the milestone to rename or create, the milestone of the next minor version (already there, or
just created with its URL), the open issues to move, the issues that may belong to the release, the closed issues
found in the milestone of a later version and the question about them, and remind the
maintainer to close the milestone. Then wait until the maintainer says the milestone is done, or chooses to skip it,
before going on with [step 2](#2-breaking-changes-and-deprecations). Keep the milestone URL: the `## Resources` section
of the draft release asks to validate it.

### 2. Breaking changes and deprecations

- List commits whose title contains `!` per semver (`type!:` or `type(scope)!:`):
  `git log v<previous>..origin/main --oneline | grep -E '^[a-f0-9]+ [a-z]+(\([^)]+\))?!:'`
- Also list commits declaring a `BREAKING CHANGE:` footer, which catches a breaking change whose title
  lacks the `!`: `git log v<previous>..origin/main --format='%h %s' --grep='^BREAKING CHANGE'`. The two
  lookups usually overlap; merge them by commit hash.
- Read the linked PR of each one for the full rationale and impact, not just the commit message (see Core rules).
- Classify each breaking change: every user, or TypeScript users only (see Core rules).
- Cross-check `CHANGELOG.md` (the `## Unreleased` section, plus the target version section if already
  added): verify every breaking change from the commits has a matching CHANGELOG entry. List the missing ones:
  they are added in [step 10](#10-changelog-entry).
- List the deprecations: the `@deprecated` tags added to the sources, which commit messages rarely mention:
  `git diff v<previous> origin/main -- packages/core/src | grep -E '^\+.*@deprecated'`. Find the commit of each one
  with `git log -S'@deprecated' v<previous>..origin/main -- <file>`.
- Deprecations are not recorded in `CHANGELOG.md`, which lists breaking changes and behavior changes. They go
  to the "Deprecated APIs" section of the release notes only (see [step 7](#7-release-notes-body)).

### 3. Features (validate with the user first)

- Extract `feat` commits: `git log v<previous>..origin/main --oneline | grep -E '^[a-f0-9]+ feat(\([^)]+\))?!?:'`
- For each candidate, read the linked PR (see Core rules): its description often has context, code
  examples and screenshots not in the commit message, which can be reused directly in the highlight.
- Produce a **pre-list** of candidate highlights and present it to the user to validate the level of
  detail **before** writing the prose. Do not write the Highlights section until the user approves.
- Link each highlight to its real PR (`For more details, see #<PR_NUMBER>.`), taken from the commit
  (merge commits and squashed commits usually carry the `(#NNNN)` suffix). No PR number found → leave
  a `TODO`.

### 4. Bug fixes (excluded by default)

- Do **not** document bug fixes by default.
- Still present the list of `fix` commits to the user so they can decide, case by case, which (if any)
  deserve a mention: `git log v<previous>..origin/main --oneline | grep -E '^[a-f0-9]+ fix(\([^)]+\))?!?:'`
- Ask it as a multi-select menu whose first option is `None`, the default answer, documenting no fix. Never question
  that answer.

### 4b. Media of the highlights (validate with the user first)

Once the highlights and the fixes are selected, collect the images and videos that show each change, then let the
user choose which ones go into the release notes: a screenshot or a short video shows a change better than a
paragraph.

**Collect.** For the PR of each highlight and selected fix, and for the issues it closes, which for a bug often hold
the screenshot of the behavior before the fix:

```bash
# issues closed by the PR
gh pr view <NNNN> -R maxGraph/maxGraph --json closingIssuesReferences -q '.closingIssuesReferences[].number'
# media of the PR, then of each closed issue, with their context
.claude/skills/release/collect-media.sh pr <NNNN>
.claude/skills/release/collect-media.sh issue <issue number>
```

The script ignores the comments and the badges of the bots (SonarQube, CodeRabbit, Dependabot), and prints one line
per media: its source (description, comment or review, and its author), the media, then its context: the Markdown
heading above it, its `alt` text, the text on the same line, and the last line of text above it.

**Name each media from its context**, in this order: the `alt` text when it says something (not a file name such as
`image.png` or `Screenshot 2024-...`), the text on its line, the line above it (often "Before:", "Current behavior:"),
then the heading. The PR was reviewed, so a media posted without explanation usually got one later in the discussion:
when the context says nothing, read the comments and reviews of that source, including the inline review comments
(`gh api repos/maxGraph/maxGraph/pulls/<NNNN>/comments`), for the explanation. Never invent what a media shows. If
nothing explains it, name it by its position, `#1025: media 2 of 2`, say "no explanation found" in the option
description, and list it in the final report.

**Choose.** Ask one multi-select question per highlight or fix that has media, with the [menu rules](#core-rules):

- `None` first, then one option per media: the PR media first, then those of the closed issues.
- The label gives the source and the caption, for instance `#1025: current behavior` or
  `issue #841: orthogonal routing`. The description gives the URL, so that the user can open it to judge.
- A before/after pair is a single option, so that it cannot be split by accident.
- With more than 3 media, split them over several questions of the same highlight.
- A highlight without any media gets no question: the final report says it.

**Insert.** Only the media the user ticked go into the release notes, in [step 7](#7-release-notes-body). A bare
`https://github.com/user-attachments/assets/...` URL is usually a video, which GitHub renders as a player only on a
line of its own: keep it that way, with its caption above it.

### 5. Bundle sizes of the examples

Do not build anything: the sizes are read from the bundle size history and from the CI logs. Build locally only
as a [fallback](#fallback-build-locally). Read [`.claude/shared/bundle-sizes/README.md`](../../shared/bundle-sizes/README.md)
first: it explains how the CI prints the sizes and the traps of reading them, and the commands below use its script,
`S=.claude/shared/bundle-sizes/ci-bundle-sizes.sh`.

The history is stored in `docs/release-history/`, read its `README.md` first: one CSV per repository
(`maxgraph-examples.csv`, `maxgraph-integration-examples.csv`), one row per version, sizes in kB, columns named
after the examples as printed by the CI.

**Previous version.** Read the row of `<previous>` in both CSV files. Also read the rows labelled
`<previous> (...)`, which give the sizes of the previous version after a change of the build tooling, and the notes
of `docs/release-history/README.md` about these versions.

**maxGraph repository, current version.**

```bash
git fetch origin main
$S main-run origin/main   # <run> <run sha>
$S csv <run>
```

- `main-run` only takes successful runs, and fails when commits changing a file that triggers `build.yml` landed
  after the latest one. Look at the latest run of `main` then: if it failed because an example exceeds its size
  budget, do not use the sizes and report it to the user, since the growth must be checked and the limit updated on
  `main` before the release. Otherwise wait for a run on a more recent commit, or ask the user.

**maxgraph-integration-examples repository, current version.** The `build_projects (development)` job of the
`check-typescript-projects.yml` workflow builds the projects against an `npm pack` of the `main` branch of
`maxGraph`, and prints the sizes in the same format.

```bash
gh run list -R maxGraph/maxgraph-integration-examples --workflow check-typescript-projects.yml --limit 10 --json databaseId,headBranch,headSha,conclusion,createdAt,event -q '[.[] | select(.headBranch=="main")]'
$S csv <run> maxGraph/maxgraph-integration-examples "build_projects (development)"
```

The `csv` command is not tied to the `maxGraph` repository: pass the repository and the job name.

- **Check which `maxGraph` commit was built.** The `build_maxgraph_dev_package` job prints it:
  `gh run view <run> -R maxGraph/maxgraph-integration-examples --job <build_maxgraph_dev_package job> --log | sed -E 's/^[^\t]*\t[^\t]*\t[0-9TZ:.-]+ //' | grep -A1 'git log -1 --format=%H'`.
  Compare it with `gh api repos/maxGraph/maxGraph/commits/main -q .sha`. If they differ and the commits in between
  change `packages/core` (outside Markdown files), the sizes are stale: ask the user to dispatch the workflow,
  `gh workflow run check-typescript-projects.yml -R maxGraph/maxgraph-integration-examples --ref main`, and tell
  them that it also redeploys the GitHub Pages demo of that repository. Never dispatch it without the user's OK.
- **Baseline with the current tooling.** The `build_projects (release)` job of the same run builds the projects
  with the released `<previous>` from npm and the current tooling of the repository. Read its CSV the same way: it
  gives the sizes of `<previous>` with today's tooling, so comparing it with the `development` job isolates the
  effect of `maxGraph`: `$S csv <run> maxGraph/maxgraph-integration-examples "build_projects (release)"`. When these
  values differ from the last `<previous>` row of the CSV (plain or `<previous> (...)`), the tooling of the repository
  changed since that row was recorded: look for the dependency upgrades merged in the meantime (`git log` of the
  integration repository, `chore(deps` PRs), and add a tooling row named after them in [step 11](#11-bundle-size-history), with a note in the README.
- **A breaking change can break the build of the integration projects.** The `development` job then fails and
  prints no usable size. The fix is done in advance through a PR on the integration repository. Ask the user for
  that PR, and read the `build_projects (development)` job of its latest run instead (the workflow also runs on
  pull requests): `gh run list -R maxGraph/maxgraph-integration-examples --workflow check-typescript-projects.yml --branch <pr branch>`.

**Size information from the pull requests.** Pull requests that change the bundle size often carry a comparison
table (before/after, or against the previous version). Look at the PRs of the range labelled `enhancement` or
`refactor`, or whose title starts with `feat`, `refactor` or `perf`, and at the toolchain upgrades
(`chore(deps-dev): bump` of `vite`, `webpack` or `typescript`). TypeScript counts as toolchain: it compiles
`packages/core/lib`, which every example bundles, and its bumps carry neither of these labels nor these prefixes:

- `gh pr view <NNNN> --json body,comments,reviews` and look for size tables. When a PR has none, the
  [`pr-bundle-size`](../pr-bundle-size/SKILL.md) skill builds it from the CI logs.
- Keep the intermediate values: they explain where a size change comes from, and the release notes can show them
  as extra columns (see [step 8](#8-bundle-size-paragraph)). For example, the v0.20.0 release notes had the columns
  `v0.19.0 | enums removal | EdgeStyles tree-shaking | v0.20.0`.
- Watch the toolchain upgrades: their effect must not be attributed to `maxGraph`. Compare the new sizes with the
  last `<previous> (...)` tooling row when there is one. For the integration projects, the `release` job gives this
  baseline directly (see above). For the maxGraph examples, there is no such job: when an upgrade has no tooling row
  yet, tell the user, who may add one.

#### Fallback: build locally

Only when the CI data is not available (no usable run, logs expired), and after asking the user:

- **Load Node first.** `npm` is not on the `PATH` in a non-interactive shell. Source nvm and select
  the repo version before any build, otherwise the build fails with `npm: command not found`:
  ```bash
  export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"; nvm use
  ```
- **Build core first.** `build-all-examples.bash` only builds the examples; they bundle
  `@maxgraph/core` from `packages/core/lib`, so a stale or missing `lib/` yields wrong sizes. Run
  `npm run build -w packages/core` before the examples.
- Then run `./scripts/build-all-examples.bash --fail-at-end`. Delegate the whole build to the
  `build-runner` agent, asking it for the final table and CSV, to keep the verbose output out of context. The script
  prints a markdown table and a CSV of bundle sizes at the end. Without `--fail-at-end`, the script stops at the
  first example exceeding its size budget and never prints the sizes.
- The integration projects cannot be built from this repository: ask the user.

### 6. Documentation changes (validate with the user first)

The release notes mention the **significant** documentation additions or changes. It is a curated selection, not
a list of every documentation PR: the automatically generated list below `## Resources` already has a
`📝 Documentation` category with all of them.

**List the candidates.**

- Commits touching the documentation:
  `git log v<previous>..origin/main --format='%h %s' -- packages/website/docs docs README.md`
- `docs` commits, which also catch API documentation changes made in the JSDoc of the sources:
  `git log v<previous>..origin/main --oneline | grep -E '^[a-f0-9]+ docs(\([^)]+\))?!?:'`
- Pages added, the strongest signal of a significant change:
  `git diff --name-status --diff-filter=A v<previous> origin/main -- packages/website/docs docs`
- Read the linked PR of each candidate (see Core rules) to understand what the change brings to the
  reader, not only which files it touches.

**Criteria for a significant change.** A candidate qualifies when it meets at least one of:

- **New page or new section** of the website, e.g. a dedicated tree-shaking page, a roadmap page, or a
  new Guides section grouping task oriented pages.
- **Substantial rewrite** of an existing page that changes what the reader learns from it: new
  concepts explained, a restructured page, or a recommended way of doing something that changed.
- **Documentation of a change of this release** that a user has to read to adopt it, such as a
  migration guide update for a breaking change or the page of a new feature. Link it from the matching
  breaking change or highlight as well.
- **API documentation (JSDoc) changes that alter the advice given to users**, such as replacing an
  outdated recommendation. Link to the API page on the website when there is one.
- **Contributor documentation of broad interest**, such as architecture decision records (`docs/adr`)
  or a new page of the development section. Group these in a short "For contributors" list at the
  end of the paragraph.

A candidate does **not** qualify when it only fixes typos, wording, broken links or formatting,
updates code samples without changing what they teach, or concerns the configuration of AI agents
(`AGENTS.md`, `.claude/`).

**Present a pre-list** of the qualifying candidates, and of the borderline ones with the criterion
hesitated on, and let the user validate it **before** writing the paragraph, as for the highlights.

## Preparation, part 2: write the release content and open the pull request

Write the release notes first (steps 7 to 9), then derive the `CHANGELOG.md` entry from them (step 10), and end with
the preparation pull request (step 11d).

**Write on a preparation branch created from the release snapshot.** Part 1 only reads, so it can run from any branch.
Part 2 writes `CHANGELOG.md`, the bundle size history and the core test history, which must start from the version of
these files on `origin/main`: written on another branch, they would start from that branch's version. Before step 7:

1. Refresh the remote ref, since the local `origin/main` dates from step 1: `git fetch --tags origin main`.
2. Check that `origin/main` is still at the release snapshot recorded in [step 1](#1-determine-the-versions). If it
   moved, stop and list the new commits (`git log --oneline <snapshot>..origin/main`): they would be missing from the
   version, the content and the sizes. Restart part 1 on the new range, offering the answers already given as the
   default choices so that the user only reviews what the new commits change.
3. Check that the working tree is clean. If it is not, stop and ask the user to commit or put the changes aside, and
   never stash or discard them yourself.
4. Ask the user, with a menu, to create the branch `chore/prepare_release_<target>` from the snapshot and switch to it:
   `git switch -c chore/prepare_release_<target> <snapshot>`. When the branch already exists, from a previous run,
   stop and ask the user what to do with it.

### 7. Release notes body

Read the `body:` block in `.github/workflows/create-github-release.yml`. Use its content **from the
beginning up to (but NOT including) the `## Resources` section** as the structure to fill in: one-line
summary, Breaking changes, Removal of deprecated API, Deprecated APIs, Highlights (including the Bundle size
and Documentation paragraphs).

- **Breaking changes, Removal of deprecated API, Deprecated APIs**: from [step 2](#2-breaking-changes-and-deprecations),
  split by audience (see Core rules). Add a before/after migration snippet for any breaking change that alters call
  sites. Drop a section entirely if it has no content.
- **Highlights**: from the pre-list validated in [step 3](#3-features-validate-with-the-user-first), and the fixes
  the user chose in [step 4](#4-bug-fixes-excluded-by-default). For API-facing highlights (new helper, new
  option), include a before/after code example (see Core rules).
  Include the media chosen in [step 4b](#4b-media-of-the-highlights-validate-with-the-user-first), with their caption,
  after the explanation and before the code example. Leave no placeholder when a highlight has none: the final report
  says it.
- **One-line summary**: draft it from the breaking changes and highlights, in bold between two `⚡`, as in the
  template (e.g. "⚡ **This new version improves modularity and fixes important memory leaks.** ⚡").
  Present it to the user for approval like the feature list. It is reused, without the emoji and the bold, in the
  `CHANGELOG.md` entry.

Write the result to `RELEASE_NOTES_DRAFT.md` at the repo root (ignored by `.gitignore`), unless the draft release
already exists (see [Finalization](#finalization-finalize-the-github-release)).

### 8. Bundle size paragraph

A single `### Bundle size` paragraph of the Highlights describes the examples of both repositories, followed by
one table per repository. Do not split the description of the changes from the results, as v0.20.0 did with a
separate section.

- Start with a short explanation of the size changes, per repository: which change of the release causes them
  (link the PRs found in [step 5](#5-bundle-sizes-of-the-examples)), and which part comes from a toolchain upgrade.
  If the sizes grew, say so in the title and the explanation.
  The reading rules of [`.claude/shared/bundle-sizes/README.md`](../../shared/bundle-sizes/README.md) apply to this
  explanation. For the toolchain rule, compare with the tooling row when there is one (see
  [step 5](#5-bundle-sizes-of-the-examples)).
- Then copy **verbatim** the following block, replacing only `<target>`. It is mandatory in every release notes,
  so that each one can be read on its own:

  ```markdown
  > [!NOTE]
  > - What each example contains: see the [examples of the maxGraph repository](https://github.com/maxGraph/maxGraph/blob/v<target>/packages/website/docs/demo-and-examples.md) and the [projects of the maxgraph-integration-examples repository](https://github.com/maxGraph/maxgraph-integration-examples/blob/v<target>/README.md).
  > - In the `maxGraph` repository, the `js-example*` examples are built with webpack and the size is the one of the whole application. The `ts-example*` examples are built with Vite and the size is the one of the `maxGraph` chunk only, which doesn't include the rest of the application.
  > - In the `maxgraph-integration-examples` repository, the size is the one of the whole application, whatever the bundler.
  > - The bundlers used in these examples are not tuned, they are mainly using the default configuration. So, it is probably possible to improve the tree-shaking efficiency in these examples.
  ```

  The `maxgraph-integration-examples` tag is created shortly after the `maxGraph` one, with the same version.
- **Tables**: one row per example, named as in the CSV files, sizes in kB. Columns: `<previous>`, then the tooling
  row `<previous> (...)` when the history has one, then the intermediate values worth showing (one column per PR,
  named after the change), then `<target>`. Use the same columns for both tables when the data exists, and `N/A`
  for an example that did not exist in a version.

### 9. Documentation paragraph

Fill the `### Documentation` paragraph of the Highlights, after the bundle size tables, with the changes validated
in [step 6](#6-documentation-changes-validate-with-the-user-first). Drop the paragraph when there are none.

One list item per page or group of related pages: what the reader finds there, a link to the published page
(`https://maxgraph.github.io/maxGraph/docs/<path>`, the path of the file under `packages/website/docs` without its
extension, unless its front matter sets a `slug`), and the PR (`see #<PR_NUMBER>`). Link to files outside the
website, such as ADRs, with a permalink pinned to a commit SHA.

- **A section has no file of its own.** When its `_category_.json` declares a `generated-index` link, Docusaurus
  publishes its index at `https://maxgraph.github.io/maxGraph/docs/category/<slug of the label>`, for instance
  `/docs/category/guides` for the `Guides` label. Check that the path exists after
  `npm run build -w packages/website`, under `packages/website/build/docs/category/`, rather than deriving it.
- **Check every claim made about a group of pages on each page of the group.** A statement true for the new pages
  may be false for an older one moved into the same section. For instance, the guides added in 0.25.0 state the
  version they were verified with, while the mxGraph migration guide moved next to them stopped being updated at
  0.18.0, so "each guide is verified with this version" was wrong. Read the version statement, the scope and the
  prerequisites of each page instead of generalizing from the first ones.

### 10. CHANGELOG entry

Turn the `## Unreleased` section into the entry of the new version, as previous releases did: insert the version
heading right after the `_**Note:** Yet to be released breaking changes and behavior changes appear here._` line,
so that the pending entries become those of the new version, and keep the `## Unreleased` heading and its note above
it.

```markdown
## <target>

Release date: `<YYYY-MM-DD>`

For more details, see the [<target> Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v<target>) on the GitHub release page.

<one-line summary approved in step 7, without the emoji and the bold>

**Breaking Changes**:
- ...
```

- **Release date**: ask the user for the planned release date (default: today).
- **Breaking changes**: keep the existing entries, and add the missing ones listed in
  [step 2](#2-breaking-changes-and-deprecations) **after** them. Split them by audience (see Core rules). Write the
  added ones at the summary level: the details, migration snippets and rationale belong to the release notes.
- **Existing entries are left as they are**, even when they are more detailed than a summary: do not shorten or
  reword them. Moving an existing entry to the TypeScript group, with its text unchanged, is the only change
  allowed. Tell the user which existing entries are detailed and were left unchanged, so they can shorten them by
  hand if needed.
- **No breaking change**: write it explicitly, `**Breaking Changes**: none.`, since the entry details nothing else
  than the summary and the breaking changes.
- Keep an existing `**Behavior Changes**:` or `**Other Changes**:` section as is.
- `CHANGELOG.md` is not a release notes body: keep its existing wrapping style.

### 11. Bundle size history

Append the sizes of `<target>` to both CSV files of `docs/release-history/`: one row, `Version` set to
`<target>`, values as printed by the CI, in the column order of the header. A new example gets a new column, with
`-` for the previous versions.

- When the release contains a toolchain upgrade whose effect was measured or extrapolated, the corresponding
  `<previous> (...)` tooling row is added to the CSV at the same time, before the `<target>` row. For the
  integration projects, its values come from the `build_projects (release)` job (see
  [step 5](#5-bundle-sizes-of-the-examples)).
- When a value needs an explanation (tooling row, extrapolated value, unexplained change), add a note for that
  version in the "Notes on some versions" section of the bundle size history, in `docs/release-history/README.md`.
  Only the values that need it are commented.

### 11b. Size budgets of the examples

Each example of this repository declares a size budget, see `.claude/rules/tooling/bundle-size-budgets.md`. The CI
fails when a bundle grows past its budget, but nothing happens when it shrinks: the budget keeps the old size and
silently becomes loose. Between 0.25.0 and 0.25.1, every example lost 1 to 3 kB and no budget followed. Catch up
here, so that each release leaves the budgets at the sizes it ships.

For each example of `docs/release-history/maxgraph-examples.csv`, compare the `<target>` value with the budget
declared on `origin/main`:

- the `chunkSizeLimitInKB` constant of `packages/<example>/vite.config.js`, in kB;
- the `maxAssetSize` of `packages/<example>/webpack.config.js`, in bytes.

The expected budget is the value rounded up to the next kB. The CSV keeps 2 decimals of the size in kB, so a value
ending in `.00` may hide up to 4 bytes above the kB: measure the exact size before rounding it.

When a budget is above the expected one, tighten it:

- **Vite examples**: set `chunkSizeLimitInKB` to the expected value.
- **webpack examples**: set `maxAssetSize` to the expected value, and recompute `maxEntrypointSize` as well: it
  measures the bundle plus the extracted CSS, so it drifted by the same amount. The CI logs only print the
  entrypoint in KiB rounded by webpack, which is not precise enough, so build the webpack examples locally after
  asking the user (see the [fallback](#fallback-build-locally) for the setup) and add the sizes of
  `dist/main.*.js` and `dist/*.css`, then round the sum up to the next kB.

Never raise a budget here: a size above its budget already failed the CI, and that growth is checked in the pull
request that caused it.

### 11c. Core test history

Follow the [`core-test-history`](../core-test-history/SKILL.md) skill with `v<target>` and the release date asked in
[step 10](#10-changelog-entry). It runs the tests of `packages/core` with coverage on the release snapshot, appends the
row to `docs/release-history/core-tests.csv` and compares it with the previous release: include that comparison in
the final report. The working tree already holds the uncommitted changes of steps 10 to 11b, which are outside
`packages/core`, as the skill expects. The snapshot still carries the development version, `0.25.3-dev` for instance:
that is expected, the release commit only replaces the version strings, so the tested code is the released one.

### 11d. Preparation pull request

List the files changed, so the user can review them before anything is committed:

- `CHANGELOG.md`, with the entry of `<target>`;
- `docs/release-history/maxgraph-examples.csv` and `docs/release-history/maxgraph-integration-examples.csv`,
  and `docs/release-history/README.md` when a note was added;
- `docs/release-history/core-tests.csv`, with the `v<target>` row and its comparison with the previous release;
- the `webpack.config.js` and `vite.config.js` files of the examples whose budget was tightened in
  [step 11b](#11b-size-budgets-of-the-examples), with the old and new values;
- `RELEASE_NOTES_DRAFT.md`, ignored by git and never committed: the release notes body, reused in
  [Finalization](#finalization-finalize-the-github-release) to update the draft release.

Also list the existing `CHANGELOG.md` entries left unchanged although detailed (see [step 10](#10-changelog-entry)),
and give the media assessment of the highlights, one line per highlight and per selected fix: the media found in the PR
and in each closed issue, those chosen and inserted, or "no media found in #NNNN, nor in the issues it closes" so that
the maintainer can decide whether to add a screenshot or a video by hand. Flag the media named by their position
because nothing explained them.

Once the user has reviewed the files, ask with a menu whether to commit them and open the pull request. Then:

1. Commit them, with the subject `chore(release): prepare version <target>` and a body following the commit
   conventions of the repository.
2. Push the branch: `git push -u origin chore/prepare_release_<target>`.
3. Open the pull request. Its title is **exactly** `chore(release): prepare version <target>`: the squash merge keeps
   it as the subject of the preparation commit, and the `Release` workflow recognizes the preparation commit by it.
   Its description gives the one-line summary, the milestone, the files changed, and reminds the reviewer to merge
   nothing else between this merge and the launch of the `Release` workflow. Propose the labels and let the user
   choose.

Then tell the user the next steps: review and squash merge the pull request without changing its title, ideally on the
day of the release date written in `CHANGELOG.md`, then run `/release` again, which launches the publication.

## Publication: launch the release workflow

The `Release` workflow (`.github/workflows/release.yml`) creates the release commit, the tag `v<target>` and the
development commit, all signed by GitHub, then checks that the tag started the workflows publishing the package and
creating the draft GitHub release. See the "Phase 2: Publication" section of the release how-to.

1. **Show what will be released**: the head of `origin/main`, the preparation commit found in
   [step 0](#0-find-where-the-release-stands), or the release commit when a previous run stopped after it.
2. **Ask** with a menu whether to launch the workflow, saying that the tag publishes the package to npm and cannot be
   deleted.
3. **Launch** it, then find its run, created after the launch:

   ```bash
   gh workflow run release.yml -R maxGraph/maxGraph --ref main -f version=<target>
   gh run list -R maxGraph/maxGraph --workflow release.yml --limit 1 --json databaseId,url,status,createdAt
   ```

4. **Follow** it with `gh run watch <run id> -R maxGraph/maxGraph --exit-status`, run in the background, and report its
   URL at once.
   - **`startup_failure`, without any job**: the user is not allowed to launch the workflow, see the how-to. Stop.
   - **Failure**: show the failing step and its error, `gh run view <run id> -R maxGraph/maxGraph --log-failed`, match
     it with the "When the workflow fails" section of the how-to, and say what to do. Offer to launch the workflow
     again only once the cause is fixed: a new run resumes where the failed one stopped.
   - **Success**: `gh run view <run id> -R maxGraph/maxGraph` lists the notices of the run: the commits, the tag, and
     the runs of the `Publish NPM Package` and `Create GitHub release` workflows, or a warning that one of them was not
     found. Report them.
5. **Follow the two runs started by the tag**, in the background too, and report each conclusion. When
   `Publish NPM Package` fails, point to the "Publish the npm package manually" section of the how-to, and to the case
   of a package that cannot be published. When `Create GitHub release` succeeds, the draft release exists: go on with
   [Finalization](#finalization-finalize-the-github-release).

## Finalization: finalize the GitHub release

### 12. Update the draft

The content is prepared **before** the tag exists, when the GitHub draft release does not exist yet, and the draft is
finalized **after** the `Create GitHub release` workflow has created it.

First check whether the draft exists: `gh release view v<target> --json isDraft -q .isDraft`.

- **No release found** (preparation): write to a file, see the alternative below. Do not offer to
  update the draft.
- **Draft found** (finalization): when the user is OK with the content, ask whether to update it in
  place. If a `RELEASE_NOTES_DRAFT.md` from the preparation exists, start from it and refresh what
  may have changed since (commits merged after the preparation, final bundle sizes).
- **Release found but already published** (`isDraft` is `false`): stop and ask the user.

**Preferred: update the draft in place (only after explicit user OK).**

1. Fetch the current draft body into a file at the repo root:
   `gh release view v<target> --json body -q .body > RELEASE_BODY_CURRENT.md`
2. Split it at the `## Resources` line. Everything from `## Resources` onward is the **preserved
   suffix** and must be kept **byte-for-byte**.
3. Write the new body to `RELEASE_BODY_NEW.md`: generated top section + the preserved suffix (starting
   at `## Resources`).
4. **Keep the release date already in the draft.** The workflow set the real date on the first line
   (`_Version <version> released on <date>._`); reuse that exact line from the current draft instead of
   the generated `<RELEASE_DATE>` placeholder, so the finalize step never overwrites the actual date.
5. Show the user exactly what will be preserved before applying, then:
   `gh release edit v<target> --notes-file RELEASE_BODY_NEW.md`
6. Delete `RELEASE_BODY_CURRENT.md` and `RELEASE_BODY_NEW.md` once the draft is updated.

Guard: if `## Resources` is not found in the current draft body, **stop and ask the user** instead of
editing (do not risk overwriting content that cannot be regenerated).

**Alternative: write to a file.**

When the draft does not exist yet, or the user prefers not to touch it, write the generated top section
to `RELEASE_NOTES_DRAFT.md` at the repo root. This file is already ignored by `.gitignore`.

### 13. Announcement

The user publishes the release, never the skill, after ticking the box creating a discussion in the `Announces`
category. Once it is published:

1. **Find the discussion**: `gh api repos/maxGraph/maxGraph/releases/tags/v<target> -q .discussion_url`. When it is
   empty, the box was not ticked: say so and stop.
2. **Title**: the announcements are titled `✨ Announcing maxGraph <version> 🎉`. Propose that title with a menu, then
   apply it with the GraphQL `updateDiscussion` mutation, the discussion id being read with
   `repository(owner: "maxGraph", name: "maxGraph") { discussion(number: <N>) { id title } }`. Print the old and the
   new title.
3. **Pins**: GitHub has no API to pin or unpin a discussion, so the user does it on the discussion page. Read the
   pinned discussions:

   ```bash
   gh api graphql -f query='{repository(owner:"maxGraph",name:"maxGraph"){pinnedDiscussions(first:10){nodes{discussion{number title url category{name}}}}}}'
   ```

   A repository pins at most 4 discussions. When fewer are pinned, ask the user to pin the new announcement. When 4
   are, take among the pinned ones of the `Announces` category the one of the oldest version, compared by the version
   number in its title and not by date, and ask the user to unpin it first. Print what to do with the links, for
   instance `unpin #1225 (0.25.0), then pin #1360 (0.26.0)`, and say that it cannot be done through the API. Once the
   user says it is done, read the pinned discussions again and report them.

## Success criteria

- No `TODO` or template placeholder left, including the prompts about screenshots and examples.
- The one-line summary is drafted, approved by the user, and identical in the release notes and `CHANGELOG.md`.
- Each documented feature links to a real `#PR`.
- Only the media the user chose are in the release notes, and the final report gives the media assessment of every
  highlight and selected fix, including those without any.
- Every breaking change of the range has a `CHANGELOG.md` entry, split by audience, or the entry states
  `**Breaking Changes**: none.`
- The bundle size paragraph contains the mandatory note block verbatim, and both tables match the CSV files.
- Both CSV files have a `<target>` row, and every value needing an explanation has a note in the README.
- `core-tests.csv` has a `v<target>` row measured on the release snapshot, with all the tests passing.
- No example budget is above its size rounded up to the next kB.
- The Documentation paragraph, when present, only holds changes the user validated, each linking to its
  published page and its `#PR`.
- The `CHANGELOG.md`, CSV and budget changes are committed on the preparation branch only, and the pull request is
  titled `chore(release): prepare version <target>`.
- The skill never makes the release commit, the tag or the development commit, and never pushes to `main`.
- The `## Resources` section and everything after it is preserved unchanged in the draft.
- The release date on the draft's first line is preserved (never overwritten by the placeholder).
