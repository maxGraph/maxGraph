---
description: Explain how to do a release of maxGraph.
---

# Release how-to

This page is for the maintainers who release a new version of `@maxgraph/core`. It walks through the whole release, from choosing the version to announcing it, in three phases: a pull request prepares the content of the release, a GitHub Actions workflow publishes it, and the release notes are then finalized on the GitHub release page.

The `release` Claude Code skill (`.claude/skills/release`), invoked with `/release`, guides you through the three phases: it prepares and opens the pull request, launches the workflow and follows its run, then updates and publishes the GitHub release. With the skill, your part is mostly to answer its questions and to review what it produces. The sections below describe what is done at each step, so that you can check it, or do it by hand without the skill. Each of them starts with a reminder of what the skill does there.

| Phase | What | How | Result |
|---|---|---|---|
| [1. Preparation](#phase-1-preparation) | version choice, milestone, release notes, `CHANGELOG.md`, bundle size and test histories, size budgets | a pull request, prepared with the `release` Claude Code skill, reviewed and squash merged as usual | the **preparation commit** on `main` |
| [2. Publication](#phase-2-publication) | release commit, tag, next development version | the `Release` GitHub Actions workflow, launched by hand | the tag `v<version>`, which publishes the npm package and creates the draft GitHub release |
| [3. Finalization](#phase-3-finalization) | release notes and announcement | the GitHub release page, updated by the `release` skill or by hand | the published GitHub release and its announcement |

Run the three phases one after the other, ideally the same day: between the merge of the preparation pull request and the publication, `CHANGELOG.md` already describes the version while the code still carries the development version. Do not merge any other pull request in between.

The reasons behind this process are recorded in [ADR 0005](https://github.com/maxGraph/maxGraph/blob/1be4c51a1c03b2dccd9e3851f1331c4b8aec4bf3/docs/adr/0005-automate-the-release-tag-with-a-github-app.md).

## Prerequisites

- Releases are done from the default branch, `main`.
- Ensure that all GitHub Actions runs of `main` are successful.
- Make sure that the documentation is up-to-date.

## Phase 1: Preparation

**With the skill**: run `/release`. It follows the steps below in this order: it starts with the version, then manages the milestone once the version is known, goes on with the release notes, and ends by opening the preparation pull request.

### Version

**With the skill**: it computes the version from the conventional commits since the latest release, proposes it, and waits for your confirmation.

Between two releases, the `main` branch carries a development version: the next patch version of the latest release with the `-dev` suffix, for instance `0.25.3-dev` after `0.25.2`. It tells a build of `main` apart from the release it follows. The development version may never be released: when the next release is a minor one, `0.25.3-dev` is followed by `0.26.0`. See [ADR 0004](https://github.com/maxGraph/maxGraph/blob/a203b3c0afcde31cc6cd91b715ee6dd4a67dd4f1/docs/adr/0004-give-main-a-development-version.md) for the reasons.

The latest release is therefore known twice: from the development version, `node scripts/versions.mjs previous-release` prints `0.25.2` for `0.25.3-dev`, and from the latest tag. Both must agree. If they do not, the development version was not set after the previous release, or was changed by hand: understand why before going further.

Decide on the new version depending on the type of changes:
- Follow [semver](https://semver.org/)
- Check the new commits since the latest release to determine the types of changes included in the new version. This can be done by:
    - running locally `git log --oneline <latest-release-tag>..HEAD` or by automatically retrieving the latest tag:
      ```bash
      LATEST_TAG=$(git describe --tags --abbrev=0)
      git log --oneline ${LATEST_TAG}..HEAD
      ```
    - going to the [latest GitHub release page](https://github.com/maxGraph/maxGraph/releases/latest) and checking the commits since this release (a link is available just above the release title).
- Until we release the first major version, bump the minor version if the release contains new features or breaking changes.
- Only release a version `X.Y.Z`: the publication workflow refuses a pre-release such as `0.26.0-rc.1`.

### Milestone management

**With the skill**: once the version is confirmed, it manages the milestones. It checks whether a milestone matches the version, the issues still open in it, the issues closed by the pull requests of the release, the issues closed since the previous release that have no milestone, the closed issues found in the milestone of a later version, and whether the milestone of the next minor version exists. Then it proposes the changes through menus: create or rename the milestone of the release, add the issues to it, move its open issues, create the milestone of the next minor version, and close the milestone. It applies only the changes you tick, reports them, and goes on with the release notes, unless you ask it to pause to do something by hand.

Check the milestone associated with the new release. **Note:** We always put issues related to a version into a Milestone whose
name matches the version.
- Make sure that the name of the milestone used for the new release version matches the name of the version being
released. Rename it if necessary.
- Verify that all issues related to the upcoming release are attached to the milestone. In particular, check the issues that
[were closed as completed without a milestone](https://github.com/maxGraph/maxGraph/issues?q=is%3Aissue+is%3Aclosed+reason%3Acompleted+no%3Amilestone+-label%3Aquestion+sort%3Aupdated-desc), ignoring the issues labelled `question`.
- Check the closed issues of the milestones of the later versions, if any (see the warning below).
- Clean up this open milestone if some issues are still open: move them to the milestone of the next minor version, or discard the milestone from them. If the milestone of the next minor version does not exist, create it.
- Close the milestone.

:::warning
An issue closed in the milestone of a later version, such as `0.26.0` when releasing `0.25.0`, was most likely done for the version being released, and its milestone was not updated. Decide for each one whether to move it to the milestone of the release, keep it where it is, or remove its milestone.
:::

### Release notes preparation

**With the skill**: it drafts the release notes and writes every change listed below. Review them.

Prepare the release notes **before** the publication, so you can publish them quickly once the release resources (npm package, examples and website assets) are available.

Release notes are documented in two places: the `CHANGELOG.md` file in the repository and the GitHub release page (the latter is initialized from a template by a GitHub Actions workflow). The detailed release notes are written first: the **one-line summary** of the `CHANGELOG.md` entry, which broadly describes the changes in the release, is derived from them, and is reused on the GitHub release page.

The skill analyzes the commits since the previous release and their linked pull requests to:
- draft the breaking changes, split between those concerning every user and those concerning TypeScript users only, the deprecation notices and the feature highlights,
- describe in full each behavior change and other change listed in `CHANGELOG.md`, which is the reference for these two sections: the release notes repeat them, rather than only linking to the file,
- select the significant documentation additions and changes to mention,
- collect the bundle size of the examples of both repositories (`maxGraph` and `maxgraph-integration-examples`) from the CI logs, and compare them with the previous version recorded in the bundle size history of the `docs/release-history` directory,
- ask you whether the release notes keep the bundle size paragraph. It proposes to drop it when the sizes barely change, or when the changes come from the bundlers of `maxgraph-integration-examples`, unless a bundler makes an example grow by more than 1 kB, which may reveal a problem in `maxGraph`,
- write the release notes body and the one-line summary,
- write the `CHANGELOG.md` entry of the new version, adding the breaking changes and behavior changes missing from the `## Unreleased` section (the `CHANGELOG.md` lists breaking changes and the behavior changes users may have to adapt to, not the other features and fixes, and the deprecation notices are in the release notes),
- append the sizes of the new version to the bundle size history,
- run the tests of the core package with coverage, and append the number of tests and the coverage of the new version to the test history (`docs/release-history/core-tests.csv`),
- tighten the size budgets of the examples whose bundle shrank, so that they match the sizes of the new version. The CI fails when a bundle exceeds its budget, but does not detect a budget left too loose after a bundle got smaller. The webpack examples are built locally for this, since their entrypoint size is not precise enough in the CI logs.

At this stage the GitHub draft release does not exist yet, so the skill writes the release notes to a local file, `RELEASE_NOTES_DRAFT.md`. It uses them again in [phase 3](#phase-3-finalization).

### Preparation pull request

**With the skill**: it commits the `CHANGELOG.md` entry, the bundle size and test histories and the size budgets on a new branch, and opens the pull request. Review and merge it.

The version itself is left alone: the files keep the development version, which the publication workflow replaces.

The title of the pull request **must** start with `chore(release): prepare version <version>`, for instance `chore(release): prepare version 0.26.0`. The squash merge keeps it as the subject of the preparation commit, and the publication workflow recognizes the preparation commit by it.

Review the pull request:
- Check the `CHANGELOG.md` entry of the new version. If you write it yourself, follow the format of the previous entries:
  - Add the version heading right after the note of the `## Unreleased` section, followed by the release date, the day you plan to run the publication.
  - Add a link to the future GitHub release, as shown below:
```
For more details, see the [0.1.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.1.0) on the GitHub release page.
```
  - Add the one-line summary of the release notes.
  - Include all breaking changes, at the summary level, or state `**Breaking Changes**: none.` when there are none.
- Check the new rows of the bundle size history and of the test history (`docs/release-history`).
- Check the size budgets of the examples (`webpack.config.js` and `vite.config.js` of the `packages/*-example*` directories).

Then squash merge it. Its squash merge on `main` is the **preparation commit**.

If another pull request is merged before the preparation one, or between its merge and the publication, prepare the release again. Do not merge a preparation pull request that `main` moved past: close it and delete its branch, locally and on GitHub, then prepare again from the current `main` (`/release` offers to do it for you), since the release notes, the bundle sizes and the test history describe the code the skill measured. A preparation pull request that was closed without being merged left nothing on `main` by itself. What counts is whether an earlier preparation of the version was merged: `CHANGELOG.md` on `main` then has a section for it without a tag. Without such a section, prepare as the first time. With it, preparing again updates the entries of the version in place: the new entries of `## Unreleased` move into its `CHANGELOG.md` section, and its rows of the bundle size and test histories are measured again and replaced, never added a second time. When the version stays the same, the test history script replaces its row with `--replace`. When the merged pull requests call for another version, a minor instead of a patch for instance, the section and the bundle size rows of the version prepared first are renamed to the new one, and its test history row is removed by hand before recording the new version without `--replace`. The publication workflow refuses to run when the head of `main` is not the preparation commit, so a pull request merged in between is never released by mistake.

## Phase 2: Publication

### Check the labels of the pull requests

**With the skill**: once the preparation pull request is merged, it lists the pull requests of the release without any label, proposes a label for each of them, and applies the ones you choose.

Before launching the workflow, make sure that every pull request merged since the previous release, the preparation one included, has at least one label. The draft GitHub release contains a list of the changes generated from these labels (see [phase 3](#phase-3-finalization)): a pull request without any label is listed in "Other Changes" instead of its category.

Go through the commits since the previous release, or start from the [merged pull requests without label](https://github.com/maxGraph/maxGraph/pulls?q=is%3Apr+is%3Amerged+no%3Alabel+sort%3Aupdated-desc), and add the missing labels:

| Label | Pull requests |
|---|---|
| `enhancement` | new features |
| `bug` | bug fixes |
| `documentation` | documentation |
| `refactor` | refactoring |
| `chore` | build, CI, tests and repository tasks |

### Launch the workflow

**With the skill**: once the labels are checked, it asks for your confirmation, launches the workflow with the version and follows the run.

Once the preparation pull request is merged and the labels are checked, launch the [Release workflow](https://github.com/maxGraph/maxGraph/actions/workflows/release.yml): in the GitHub Actions tab, select `Release`, click `Run workflow`, keep the `main` branch (the workflow refuses to run on another one), and enter the version without the `v` prefix, for instance `0.26.0`.

Only maintainers can launch it. A run launched by another user ends immediately in `startup_failure`, with the message "This run likely failed because of a workflow file issue", which does not mean that the workflow file is wrong.

The workflow first checks that `main` is ready: the head of `main` is the preparation commit of this version, `CHANGELOG.md` has its entry, and `main` carries the development version following the latest release. Then, in a few seconds:
1. it creates the **release commit** `chore(release): <version>` on `main`, setting the released version;
2. it creates the tag `v<version>` on that commit;
3. it creates the commit `chore(release): start the development of <next development version> [skip ci]` on `main`, which sets the next development version, `0.26.1-dev` after `0.26.0`. The `[skip ci]` marker avoids building `main` a second time for a change of version only.

Both commits are signed by GitHub. The tag starts two other workflows:
- [Publish NPM Package](https://github.com/maxGraph/maxGraph/actions/workflows/publish-npm-package.yml), which checks that the version of the package matches the tag and publishes it to npm,
- [Create GitHub release](https://github.com/maxGraph/maxGraph/actions/workflows/create-github-release.yml), which builds the examples and the website, and creates the draft GitHub release with these assets.

The summary of the `Release` run links both runs. If it shows a warning instead, saying that a run was not found, check the Actions tab by hand: the run may be queued or stuck, or GitHub may have an incident.

### When the workflow fails

The workflow can be re-run: it detects what a previous run already did, and resumes.

- **A check fails before any commit**: nothing was changed. Fix the cause, for instance prepare the release again when a pull request was merged after the preparation one, then launch the workflow again.
- **The release commit exists but not the tag**, and `main` still carries the version: re-run the workflow, it creates the tag on that commit, then the development commit.
- **The tag exists but not the development commit**, for instance because a pull request was merged in the meantime: re-run the workflow, it only creates the development commit. Otherwise, set the development version through a pull request, with `node scripts/update-versions.mjs --next-development`.
- **The run stops because the tag is not on the release commit**: the tag `v<version>` exists while `main` still carries the version, but it points to a commit that is not the `chore(release): <version>` commit of `main`. Do not go on, check by hand where it points and why.
- **The run stops because the version is already released**: the tag `v<version>` exists and `main` no longer carries the version. Check where the tag points: normally on the release commit of a past run, and the version is done. Otherwise, do not go on, and check by hand why it points elsewhere.
- **The run stops because the release commit exists while `main` moved on to a development version**: the tag of that release is missing. Check by hand why, and do not create it: it would publish an old commit.

A tag cannot be deleted, so a version whose tag exists is released, even if its publication failed. When the package of that version cannot be published, not even [manually](#publish-the-npm-package-manually), release a new patch version with the same content:
- publish the GitHub release of the failed version as usual, stating at the top of its release notes that the version was not published to npm and naming the patch version that replaces it;
- in the release notes of the patch version, and in its `CHANGELOG.md` entry, state that it only publishes the content of the failed version, and link to its release notes.

### Publish the npm package manually

If the [Publish NPM Package](https://github.com/maxGraph/maxGraph/actions/workflows/publish-npm-package.yml) workflow fails, and you want to publish the package manually:
- Checkout the tag that has just been created
- From packages/core:
  - run `npm publish`

## Phase 3: Finalization

**With the skill**: run `/release` once the draft GitHub release exists. It replaces the top of the draft with the prepared release notes and keeps the `Resources` section. Then review the draft: once you agree, it publishes the release with its announcement in the `Announces` category, renames the announcement, and tells you which discussion to unpin and to pin, since GitHub offers no API to do it.

The `Create GitHub release` workflow has initiated a new draft GitHub release, which needs to be updated and published.
For more details about GitHub release, follow the [GitHub help](https://help.github.com/en/github/administering-a-repository/managing-releases-in-a-repository#creating-a-release)

This new draft release includes a template to guide the writing of the content, so update the content accordingly to the
changes included in the new version.

The list of the major changes has been [automatically generated](https://docs.github.com/en/repositories/releasing-projects-on-github/automatically-generated-release-notes). Review and adjust it if necessary:
  - It is based on the labels of the merged Pull Requests included in this release and the [GitHub release configuration](https://github.com/maxGraph/maxGraph/blob/24b0cda11ab1cdb44db38f9ded3a48134d14333e/.github/release.yml).
  - If the list is incorrect (for example, an item is not in the correct category), update the label(s) or the associated
Pull Request and regenerate the list.

The GitHub workflow automatically attaches the examples and website zip files to the release as assets, so check that they are present.

The draft release already exists at this point, so it is time to update its content with what you prepared during the [Release notes preparation](#release-notes-preparation).
Replace everything above the `Resources` section (summary, breaking changes, behavior changes and other changes, highlights, the bundle size tables if any, and the documentation changes), and keep `Resources` and the automatically generated list below it. Remove the `TODO` line asking to validate the milestone URL once the link is right.
Also, keep the release date already present on the first line of the draft, which the workflow set to the actual release date.

Before you publish the release, make sure that a discussion will be created in the `Announces` category when the release
is published, by ticking the corresponding checkbox. Through the API, publishing with
`gh release edit v<version> --draft=false --discussion-category Announces` does both at once.

Publish the release.

Review the newly created discussion in the [Announces](https://github.com/maxGraph/maxGraph/discussions/categories/announces) category:
- adjust the title (the skill does it for you)
- pin the discussion and unpin the previous release announce
- see for example the [maxGraph 0.1.0 release announce](https://github.com/maxGraph/maxGraph/discussions/147).
