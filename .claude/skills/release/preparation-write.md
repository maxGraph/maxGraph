# Preparation, part 2: write the release content and open the pull request

Write the release notes first (steps 7 to 9), then derive the `CHANGELOG.md` entry from them (step 10), and end with
the preparation pull request (step 11d).

**Write on a preparation branch created from the release snapshot.** Part 1 only reads, so it can run from any branch.
Part 2 writes `CHANGELOG.md`, the bundle size history and the core test history, which must start from the version of
these files on `origin/main`: written on another branch, they would start from that branch's version. Before step 7:

1. Refresh the remote ref, since the local `origin/main` dates from step 1: `git fetch --tags origin main`.
2. Check that `origin/main` is still at the release snapshot recorded in [step 1](preparation-collect.md#1-determine-the-versions). If it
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
summary, Breaking changes, Removal of deprecated API, Behavior changes, Other changes, Deprecated APIs, Highlights
(including the Bundle size and Documentation paragraphs). Drop the Highlights section when it has no paragraph left.

- **Breaking changes, Removal of deprecated API, Deprecated APIs**: from [step 2](preparation-collect.md#2-breaking-changes-and-deprecations),
  split by audience (see Core rules). Add a before/after migration snippet for any breaking change that alters call
  sites. Drop a section entirely if it has no content.
- **Behavior changes, Other changes**: the `**Behavior Changes**:` and `**Other Changes**:` entries of `CHANGELOG.md`
  are the reference. Read those of `## Unreleased`, or of the `## <target>` section when the release is prepared again,
  and write one `###` paragraph per entry, in the section of the same name:
  - Describe every entry in full: what changes, who is concerned, and how to adapt or to keep the previous behavior,
    with a code example when it affects how users write code. Never replace the paragraphs with a link to
    `CHANGELOG.md`: the duplication is accepted, so that users do not have to open another page.
  - Start the title of an entry concerning TypeScript users only with `For TypeScript users:`, and put it last.
  - End each paragraph with its PR (`For more details, see #<PR_NUMBER>.`), and check its content against that PR and
    the current sources (see Core rules).
  - These sections do not depend on the fixes chosen in
    [step 4](preparation-collect.md#4-bug-fixes-excluded-by-default): write them even when the user documents no fix. A
    chosen fix already described there gets no second paragraph in the Highlights.
  - Drop a section that has no entry in `CHANGELOG.md`.
- **Highlights**: from the pre-list validated in [step 3](preparation-collect.md#3-features-validate-with-the-user-first), and the fixes
  the user chose in [step 4](preparation-collect.md#4-bug-fixes-excluded-by-default). For API-facing highlights (new helper, new
  option), include a before/after code example (see Core rules).
  Include the media chosen in [step 4b](preparation-collect.md#4b-media-of-the-highlights-validate-with-the-user-first), with their caption,
  after the explanation and before the code example. Leave no placeholder when a highlight has none: the final report
  says it.
- **One-line summary**: draft it from the breaking changes, behavior changes and highlights, in bold between two `⚡`,
  as in the template (e.g. "⚡ **This new version improves modularity and fixes important memory leaks.** ⚡").
  Present it to the user for approval like the feature list. It is reused, without the emoji and the bold, in the
  `CHANGELOG.md` entry.

Write the result to `RELEASE_NOTES_DRAFT.md` at the repo root (ignored by `.gitignore`), unless the draft release
already exists (see [Finalization](finalization.md#finalization-finalize-the-github-release)).

### 8. Bundle size paragraph

**Ask first whether to keep it**, with a single-select menu, giving the largest changes in kB of each repository and
their origin. The paragraph is often anecdotal, and the sizes are recorded in `docs/release-history/` in any case
([step 11](#11-bundle-size-history)). Compute two differences for each example: `<previous>` to `<target>`, and, when
there is a tooling row `<previous> (...)`, the part due to the tooling, `<previous>` to that row. The rest is the part
due to `maxGraph`. Take the first case that matches to choose the `(Recommended)` option:

1. **The tooling increases an example by more than 1 kB**: keep the paragraph. Warn the user, apart from the menu, that
   this may reveal a problem in `maxGraph`, such as code that a bundler can no longer remove: Farm 2 made its example
   grow by 43% because it kept the unused `maxGraph` classes having an `extends` clause. Offer to investigate it.
2. **`maxGraph` changes an example by 1 kB or more**, in either direction: keep the paragraph.
3. **Otherwise**, drop it: the variations are small, or come from the bundlers of the `maxgraph-integration-examples`
   repository without a notable increase.

When the user drops it, write neither the paragraph nor the tables, and check that the notes of
`docs/release-history/README.md` hold the explanations worth keeping. The rest of this step only applies when it is
kept.

A single `### Bundle size` paragraph of the Highlights describes the examples of both repositories, followed by
one table per repository. Do not split the description of the changes from the results, as v0.20.0 did with a
separate section.

- Start with a short explanation of the size changes, per repository: which change of the release causes them
  (link the PRs found in [step 5](preparation-collect.md#5-bundle-sizes-of-the-examples)), and which part comes from a toolchain upgrade.
  If the sizes grew, say so in the title and the explanation.
  The reading rules of [`.claude/shared/bundle-sizes/README.md`](../../shared/bundle-sizes/README.md) apply to this
  explanation. For the toolchain rule, compare with the tooling row when there is one (see
  [step 5](preparation-collect.md#5-bundle-sizes-of-the-examples)).
- Then copy **verbatim** the following block, replacing only `<target>`. It is mandatory whenever the
  paragraph is kept, so that each release notes can be read on its own:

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
in [step 6](preparation-collect.md#6-documentation-changes-validate-with-the-user-first). Drop the paragraph when there are none.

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

**Prepared again** ([step 0](SKILL.md#0-find-where-the-release-stands), case 4): the `## <target>` section already
exists, so do not add a second one. Note its version first: it is the version prepared first, used in steps 11 and 11c.
Move the entries added to `## Unreleased` since the first preparation into it, after its existing entries and with the
rules below, and update its release date and summary if the user changes them. When the user confirmed another target
than the version of that section, for instance a minor version because a feature was merged after a patch preparation,
rename the section, its heading and its release notes link, to the new target first. `## Unreleased` keeps its heading
and its note, and ends up with no entry. A block present in both, such as `**Breaking Changes**:` or
`**Other Changes**:`, is merged into the block of the version section, after its entries.

Otherwise, turn the `## Unreleased` section into the entry of the new version, as previous releases did: insert the
version heading right after the `_**Note:** Yet to be released breaking changes and behavior changes appear here._`
line, so that the pending entries become those of the new version, and keep the `## Unreleased` heading and its note
above it.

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
  [step 2](preparation-collect.md#2-breaking-changes-and-deprecations) **after** them. Split them by audience (see Core rules). Write the
  added ones at the summary level: the details, migration snippets and rationale belong to the release notes.
- **Existing entries are left as they are**, even when they are more detailed than a summary: do not shorten or
  reword them. Moving an existing entry to the TypeScript group, with its text unchanged, is the only change
  allowed. Tell the user which existing entries are detailed and were left unchanged, so they can shorten them by
  hand if needed.
- **No breaking change**: write it explicitly, `**Breaking Changes**: none.`, since the entry details nothing else
  than the summary and the breaking changes.
- Keep an existing `**Behavior Changes**:` or `**Other Changes**:` section as is, except when prepared again, see
  above. It is the reference of the sections of the same name in the release notes, see
  [step 7](#7-release-notes-body): when an entry changes, update its paragraph there too.
- `CHANGELOG.md` is not a release notes body: keep its existing wrapping style.

### 11. Bundle size history

Append the sizes of `<target>` to both CSV files of `docs/release-history/`: one row, `Version` set to `<target>`,
values as printed by the CI, in the column order of the header. A new example gets a new column, with `-` for the
previous versions. When the release is prepared again, the row of the version prepared first already exists: replace it
in place, with `<target>` as its `Version`, rather than adding a second row. A tooling row written by the first
preparation is named after the previous version, which does not change: keep its name, and update its values the way
they were produced, see the bullet below. A note of `docs/release-history/README.md` written for the version prepared
first is updated with the new figures, and renamed when the target changed. Neither is added a second time.

- When the release contains a toolchain upgrade whose effect was measured or extrapolated, the corresponding
  `<previous> (...)` tooling row is added to the CSV at the same time, before the `<target>` row. For the
  integration projects, its values come from the `build_projects (release)` job (see
  [step 5](preparation-collect.md#5-bundle-sizes-of-the-examples)).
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
  asking the user (see the [fallback](preparation-collect.md#fallback-build-locally) for the setup) and add the sizes of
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

When the release is prepared again, the last row of `core-tests.csv` should be the one of the version prepared first,
found in [step 10](#10-changelog-entry). Check it: if another row was added after it, stop and show both rows to the
user, who decides which ones to keep or remove before recording. If it is `v<target>`, pass `--replace`, so that it
is measured again and replaced. If the target changed, remove that last row by hand first, then record `v<target>`
without `--replace`.

### 11d. Preparation pull request

Report the files changed, which the user reviews in the pull request:

- `CHANGELOG.md`, with the entry of `<target>`;
- `docs/release-history/maxgraph-examples.csv` and `docs/release-history/maxgraph-integration-examples.csv`,
  and `docs/release-history/README.md` when a note was added or changed;
- `docs/release-history/core-tests.csv`, with the `v<target>` row and its comparison with the previous release;
- the `webpack.config.js` and `vite.config.js` files of the examples whose budget was tightened in
  [step 11b](#11b-size-budgets-of-the-examples), with the old and new values;
- `RELEASE_NOTES_DRAFT.md`, ignored by git and never committed: the release notes body, reused in
  [Finalization](finalization.md#finalization-finalize-the-github-release) to update the draft release.

Also list the existing `CHANGELOG.md` entries left unchanged although detailed (see [step 10](#10-changelog-entry)),
and give the media assessment of the highlights, one line per highlight and per selected fix: the media found in the PR
and in each closed issue, those chosen and inserted, or "no media found in #NNNN, nor in the issues it closes" so that
the maintainer can decide whether to add a screenshot or a video by hand. Flag the media named by their position
because nothing explained them.

Then commit, push and open the pull request **without asking anything**: the title, the commit message, the label and
the description are fixed, so there is nothing to validate, and the user reviews the content in the pull request.

1. Commit the files with the subject `chore(release): prepare version <target>` and **no body**: the subject says it
   all, and the pull request holds the content.
2. Push the branch: `git push -u origin chore/prepare_release_<target>`.
3. Open the pull request, after running `gh-sync-with-git` from the repository when it is available:

   ```bash
   gh pr create -R maxGraph/maxGraph --base main --head chore/prepare_release_<target> \
     --title 'chore(release): prepare version <target>' --label chore \
     --body 'Release snapshot: <full SHA of the snapshot>'
   ```

   - The title is **exactly** `chore(release): prepare version <target>`: the squash merge keeps it as the subject of
     the preparation commit, and the `Release` workflow recognizes the preparation commit by it.
   - The label is always `chore`.
   - The description is the `Release snapshot: ` line and nothing else: no summary, no list of the files, no merge
     reminder, since the diff and the release how-to already say it. [Step 0](SKILL.md#0-find-where-the-release-stands)
     compares that line with `origin/main` to tell whether the pull request is still up to date.

   Read the published title back, `gh pr view <N> -R maxGraph/maxGraph --json title -q .title`, and report a mismatch.

Then tell the user the next steps: review and squash merge the pull request without changing its title, ideally on the
day of the release date written in `CHANGELOG.md`, then run `/release` again, which launches the publication.
