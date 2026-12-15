# Preparation, part 1: collect the information

### 1. Determine the versions

The project follows [semver](https://semver.org/) and uses conventional commits, so the commit history
tells which version comes next. Compute it, then ask the user to confirm (see the "Preparation" section
of `packages/website/docs/development/release.md`).

- **Release branch**: releases are done from `main`, and the skill may run from another branch (the one carrying
  a change to the skill, for instance). Always work on `origin/main`, never on `HEAD`: run
  `git fetch --tags origin main` first. All the commands of this skill use `origin/main`. The files are written on
  a preparation branch created from it, see [part 2](preparation-write.md#preparation-part-2-write-the-release-content-and-open-the-pull-request).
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

#### Milestone management

Once the version is confirmed, manage the milestone of the release before collecting anything else, since it needs
the version (see the "Milestone management" section of the release how-to). The skill inspects the milestones,
proposes the changes, and applies **only those the maintainer ticks**. Never change a milestone or an issue without
that validation.

**Inspect.** Run the read-only checks below, in parallel.

```bash
# all the milestones, closed ones included, since a title can only be used once
gh api 'repos/maxGraph/maxGraph/milestones?state=all&per_page=100' -q '.[] | "\(.number)\t\(.title)\t\(.state)\topen=\(.open_issues)\tclosed=\(.closed_issues)\t\(.html_url)"'
# issues still open in the milestone of the release
# without --limit, gh issue list stops at 30 issues
gh issue list -R maxGraph/maxGraph --milestone "<target>" --state open --limit 1000 --json number,title
# issues closed as completed since the previous release, without milestone, questions excluded
gh issue list -R maxGraph/maxGraph --search "is:issue is:closed reason:completed no:milestone -label:question closed:>=<date of the previous release>" --limit 1000 --json number,title,closedAt -q 'sort_by(.closedAt) | reverse | .[] | "#\(.number)\t\(.closedAt[:10])\t\(.title)"'
# issues closed by the pull requests of the range: the number of each PR comes from the (#NNNN) suffix of its commit
gh pr view <NNNN> -R maxGraph/maxGraph --json closingIssuesReferences -q '.closingIssuesReferences[] | "\(.repository.owner.login)/\(.repository.name)#\(.number)"'
```

The date of the previous release is `gh release view v<previous> --json publishedAt -q '.publishedAt[:10]'`. Issues
labelled `question` are excluded: they are answered rather than implemented, so they never belong to a milestone.

`closingIssuesReferences` also returns issues of other repositories, when a PR description says "fix
jgraph/mxgraph#507" to explain where some code comes from. Keep only the issues of `maxGraph/maxGraph`.

**Closed issues in the milestone of a later version.** An issue closed in the milestone of a version after
`<target>`, such as `0.26.0` for a target `0.25.0`, was most likely done for this release, and its milestone not
updated. Take the milestones of later versions holding closed issues from the list above, then their closed issues:

```bash
# --milestone only finds the open milestones, the search finds all of them
gh issue list -R maxGraph/maxGraph --search 'milestone:"<later version>" is:closed' --limit 1000 --json number,title,closedAt,stateReason -q '.[] | "#\(.number)\t\(.closedAt[:10])\t\(.stateReason)\t\(.title)"'
```

An issue closed by a PR of the range is the strongest signal that it belongs to the release, whatever its milestone.

**Propose.** Report the findings in a few lines, then ask the changes through menus, with the
[menu rules](SKILL.md#core-rules). Mark as `(Recommended)` the option matching the expected outcome:

1. **The milestone of the release**, when the one named `<target>` is closed, for instance by a previous preparation of
   the same version: offer to reopen it before adding issues, since `gh issue edit --milestone` only finds the open
   milestones, and to close it again at the end. When the maintainer declines, do not offer points 2 and 5, which need
   it open: point 2 adds issues to it and point 5 closes it. When none is named `<target>`: a single-select question
   offering to create it, or to rename an open milestone that holds the issues of the release (such as `0.26.0` when the
   release finally ships as `0.25.3`), or to skip. When the answer is a rename, the open issues read above are those of
   `<target>`, which did not exist: list those of the milestone to rename before asking points 3 and 5, by its number,
   since the REST endpoint also returns the pull requests,
   `gh api 'repos/maxGraph/maxGraph/issues?milestone=<number>&state=open&per_page=100' --paginate -q '.[] | select(.pull_request | not) | "#\(.number)\t\(.title)"'`.
2. **The closed issues to add to it**: start with one single-select question listing every candidate below in its
   description, with its number, title, current milestone and close reason, and offering, in this order:
   - `Add all <n> issues (Recommended)`, the first choice: the candidates are found by the checks above, so the
     expected answer is to take them all. It leaves out the issues of later milestones closed as not planned, which
     were not done: they are only offered issue by issue, and the description says how many were left out;
   - `Choose issue by issue`;
   - `None`.

   Only `Choose issue by issue` leads to the detailed questions: one multi-select question per group, `None` first,
   one option per issue, its number and title in the label, why it is proposed in the description (the PR of the
   range that closed it, its current milestone, its close reason). The groups:
   - the issues closed by a PR of the range, wherever their milestone is;
   - the issues closed as completed since the previous release without milestone;
   - the other closed issues of the milestones of later versions.

   The issues not added stay where they are.
3. **The issues still open in it**: one multi-select question, `None` first, moving the ticked issues to the milestone
   of the next minor version: `0.27.0` for a target `0.26.0`, and `0.26.0` for a target `0.25.1`. Those not ticked
   then get a second question, removing their milestone or leaving them in place.
4. **The milestone of the next minor version**: the open issues move to it, and the work planned after the release
   goes there. When it does not exist among all the milestones, or when point 1 renames it into `<target>`, offer to
   create it. When it is closed, offer to reopen it rather than moving open issues into a closed milestone:
   `gh api -X PATCH repos/maxGraph/maxGraph/milestones/<number> -f state=open`.
5. **Closing the milestone of the release**: offer it once the answers above leave no open issue in it. With open
   issues left, say so and do not offer it.

Ask the questions of the same call together, and the questions depending on a previous answer (the detailed
questions of point 2, the second question of point 3, the closing) in a following call.

**Apply.** These are writes: run `gh-sync-with-git` from the repository first when it is available. Then, in this
order: create, rename or reopen the milestone of the release, create or reopen the milestone of the next minor
version (after the rename, when the rename took its title), add the closed issues, move the open ones, and close the
milestone last:

```bash
# create a milestone
gh api -X POST repos/maxGraph/maxGraph/milestones -f title='<title>' -q '"\(.number)\t\(.html_url)"'
# reopen a closed milestone, its number taken from the list above
gh api -X PATCH repos/maxGraph/maxGraph/milestones/<number> -f state=open -q '"\(.title)\t\(.state)"'
# rename a milestone, its number taken from the list above
gh api -X PATCH repos/maxGraph/maxGraph/milestones/<number> -f title='<target>' -q '.html_url'
# move an issue to a milestone, or remove its milestone
gh issue edit <N> -R maxGraph/maxGraph --milestone '<title>'
gh issue edit <N> -R maxGraph/maxGraph --remove-milestone
# close the milestone of the release, only when its counters show open=0 after the moves
gh api -X PATCH repos/maxGraph/maxGraph/milestones/<number> -f state=closed -q '"\(.title)\t\(.state)\topen=\(.open_issues)\tclosed=\(.closed_issues)"'
```

Read the result back from the counters of the milestone,
`gh api repos/maxGraph/maxGraph/milestones/<number> -q '"\(.title)\t\(.state)\topen=\(.open_issues)\tclosed=\(.closed_issues)"'`,
and not from a search or an issue list filtered on the milestone: both lag a few seconds behind an edit, and showed
none, then two, of the three issues just moved. Read them before closing the milestone too: when a move failed and
`open` is not 0, leave the milestone open and say why, even if the closing was ticked. Report what changed, with the URL
of each milestone created or renamed. A change that fails is reported, never retried with another account. A milestone
the maintainer chose not to create, rename or reopen is treated the same way, and so is a skipped one: without the
milestone of the release, drop the additions of point 2 and the closing of point 5; without the milestone of the next
minor version, drop the moves of point 3 into it. List them as not done. When the creation, the rename or the reopening
of a milestone fails, stop the writes that depend on it, the moves into it, its closing, and after a failed rename the
creation of the next minor milestone whose title it was to free, and list them as not done: closing by the number of a
milestone whose rename failed would close the other milestone.

Then go on with [step 2](#2-breaking-changes-and-deprecations), unless the maintainer asked to pause to do something
by hand. Keep the milestone URL: the `## Resources` section of the draft release asks to validate it.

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
  they are added in [step 10](preparation-write.md#10-changelog-entry).
- List the deprecations: the `@deprecated` tags added to the sources, which commit messages rarely mention:
  `git diff v<previous> origin/main -- packages/core/src | grep -E '^\+.*@deprecated'`. Find the commit of each one
  with `git log -S'@deprecated' v<previous>..origin/main -- <file>`.
- Deprecations are not recorded in `CHANGELOG.md`, which lists breaking changes and behavior changes. They go
  to the "Deprecated APIs" section of the release notes only (see [step 7](preparation-write.md#7-release-notes-body)).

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

**Choose.** Ask one multi-select question per highlight or fix that has media, with the [menu rules](SKILL.md#core-rules):

- `None` first, then one option per media: the PR media first, then those of the closed issues.
- The label gives the source and the caption, for instance `#1025: current behavior` or
  `issue #841: orthogonal routing`. The description gives the URL, so that the user can open it to judge.
- A before/after pair is a single option, so that it cannot be split by accident.
- With more than 3 media, split them over several questions of the same highlight.
- A highlight without any media gets no question: the final report says it.

**Insert.** Only the media the user ticked go into the release notes, in [step 7](preparation-write.md#7-release-notes-body). A bare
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
  integration repository, `chore(deps` PRs), and add a tooling row named after them in [step 11](preparation-write.md#11-bundle-size-history), with a note in the README.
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
  as extra columns (see [step 8](preparation-write.md#8-bundle-size-paragraph)). For example, the v0.20.0 release notes had the columns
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
