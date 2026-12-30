# ADR 0005: Automate the release tag with a GitHub App

- **Status**: Accepted
- **Date**: 2026-11-24, version commits moved to the workflow and updated against the development version of `main` on
  2026-11-29, hypotheses validated in the playground repository on 2026-12-01, accepted with its implementation on
  2026-12-08
- **Scope**: the release process, `.github/workflows/`, the tag rulesets and the Actions policies of the repository,
  the organization secrets and variables, `scripts/update-versions.mjs`, the
  [release how-to](../../packages/website/docs/development/release.md) and the `prepare-release` skill, renamed
  `release`
- **Analysis basis**: commit `032365667d5670ceb31728aa2800c4e9134aa706`, after version 0.25.2, and the release process
  read again at commit `a203b3c0afcde31cc6cd91b715ee6dd4a67dd4f1`, which gave `main` a development version
- **Related**: [analysis 005](../analyses/005-automate-release-tagging.md), which holds the evidence and the details
  of every option, [ADR 0004](0004-give-main-a-development-version.md) and
  [analysis 004](../analyses/004-identify-development-versions.md) on the development version of `main`,
  [issue #664](https://github.com/maxGraph/maxGraph/issues/664)

## Context

Between releases, `main` carries a development version, such as `0.25.3-dev`, so that its builds cannot be mistaken
for the release, see ADR 0004.

The end of a release is manual. A maintainer runs `update-versions.mjs <version>`, commits the released version together
with the changelog, the bundle size and test histories, and the size budgets of the examples, and creates a signed
annotated tag on that commit. Then they run `update-versions.mjs --next-development` and commit the next development
version. The pushes of `main` and of the tag are blocked by rulesets, so the maintainer adds a bypass for their account,
pushes the two commits and the tag, and removes the bypass. Editing a ruleset needs the admin role, which limits the
number of people able to release, and every manual step is a chance for a mistake.

The tag push starts the rest: `publish-npm-package.yml` checks that the version of the package matches the tag and
publishes it with npm trusted publishing, and `create-github-release.yml` creates the draft GitHub release from the
tag. Both trigger on `push: tags: v*`.

The goal, stated in [issue #664](https://github.com/maxGraph/maxGraph/issues/664) and an objective since the first release, is to automate the part that is still manual,
so that a release is simpler, faster and less error-prone, and that any maintainer, a user with the Maintain or Admin
role of the repository, can make one without the admin role. Ideally, a maintainer launches a GitHub Actions workflow
by hand, gives the version, and the workflow updates the version in the files, commits, creates the tag and pushes
everything. The preparation, the changelog in particular, stays manual, and the rest of the release mechanism does not
change: no tool taking over the whole release.

Two recent changes make it timely. ADR 0004 added a second version commit to every release, one more manual step.
The workflow execution protections of GitHub Actions, generally available since September 2026, make it possible to
let only maintainers launch the release workflow, which [issue #664](https://github.com/maxGraph/maxGraph/issues/664) requires.

## Decision

**The release is split in three phases. The version commits and the tag are automated.**

1. **Preparation, through a regular pull request**, which leaves the version alone: milestones and issues, release
   notes content, version choice, `CHANGELOG.md`, bundle size and test histories, size budgets of the examples. Its
   title starts with `chore(release): prepare version <version>`, and its squash merge on `main` is the **preparation
   commit**.
2. **Publication, through a `workflow_dispatch` workflow** taking the released version as input, never a pre-release.
   Two launches never run at the same time. It checks that the head of `main` is the preparation commit, so that a
   pull request merged after it is never released by mistake: when one was, the preparation is redone. It also checks
   that the changelog has the entry of the version, and that `main` carries the development version following the latest
   release. An existing tag makes it resume a previous run or stop, never start over. Then:
   1. it creates the **release commit** on `main`, setting the released version, signed by GitHub;
   2. it creates a **lightweight tag** `v<version>` on that commit. The existing tag workflows then publish the package
      and create the draft release, unchanged;
   3. it creates the commit setting the **next development version** on `main`, signed the same way. The workflow
      takes over this commit, which ADR 0004 has the maintainer make by hand.

   A re-run after a partial failure detects what was already done and resumes: at the tag when the release commit
   exists without it, at the development commit when the tag exists.
3. **Finalization**: the GitHub release notes are completed as today.

Four constraints shape how the workflow acts on the repository:

- **A tag created with the `GITHUB_TOKEN` starts no workflow.** The two release workflows would not run. The
  `GITHUB_TOKEN` cannot create the tag anyway: the `tags - creation` ruleset blocks every tag creation, and GitHub
  refuses the GitHub Actions integration as a bypass actor (reported by a third party, not tested here).
- **The version commits must be signed.** Squash merges of pull requests and commits created through the GitHub API
  are signed by GitHub. A commit pushed by a workflow with `git push` is not.
- **Without a machine user, the tag cannot be "Verified".** GitHub signs commits created through its API, not tag
  objects, and the key of a bot cannot be registered on an account.
- **By default, any user with write access can run a `workflow_dispatch` workflow**, and can read a repository secret
  by running a modified workflow from a branch. GitHub environments restrict which branch gets a secret, not who
  launches a run, and exist only per repository. The workflow execution protections of Actions, generally available
  since September 2026, restrict the launch by repository role.

**The workflow acts as a GitHub App, a bypass actor of the `tags - creation` and `default branch - require PR`
rulesets**, to create the tag and the version commits. The rules forbidding to delete, move or force-push a tag live
in a separate `tags - general` ruleset without any bypass, and `default branch - general`, forbidding to delete or
force-push `main`, has none either.

**The launch is restricted to the Maintain and Admin roles** by a workflow execution protection of the repository
(Settings, Actions, Policies), allowing `workflow_dispatch` on the release workflow to these two roles only. GitHub
enforces it before any job runs, so editing the workflow on a branch does not bypass it. The launch itself is not
prevented: a run started by another role is created, then ends in `startup_failure` without running any job.

**The client ID and private key of the App are an organization variable and secret**, whose access policy lists this
repository and the playground repository. That playground is a separate repository of the `maxGraph` organization where
the App, the workflow and the tag creation are tested first: on this repository a `v*` tag publishes to npm, and a tag
cannot be deleted to retry. A single copy of the credentials serves both, and the App is installed on these two
repositories only.

## Alternatives considered

- **Bump the released version in the preparation pull request**, the first version of this decision. The release
  would be a single reviewed commit, built by the CI of the pull request with its final version, and `main` would not
  contradict itself between the merge and the workflow run. Rejected once `main` carries a development version: the
  workflow has to commit the next development version after the tag anyway, so it needs the bypass of `main` in any
  case, and splitting the version handling between the pull request and the workflow brings nothing more.
- **The development version through a pull request opened and merged by the workflow.** No bypass of `main`, at the
  cost of the `pull_requests: write` permission, see
  [analysis 005](../analyses/005-automate-release-tagging.md#alternatives-for-the-development-commit). Rejected with
  the previous alternative: the release commit made by the workflow needs the bypass anyway.
- **`GITHUB_TOKEN` plus an explicit `workflow_dispatch` of the release workflows.** No secret to manage, but the token
  cannot create the tag under the tag rulesets, and the release workflows would stop reacting to a tag pushed by
  hand, the fallback when the automation fails.
- **A tag signed with a key of the App.** Signed, but displayed "Unverified", for one more secret.
- **A machine user with a personal access token and a GPG key**, a regular GitHub account used only by the automation.
  The only way to keep a "Verified" tag, and the tag signature is all it brings over the App: its token triggers the
  tag workflows too, and its commits created through the API are signed by GitHub too. Rejected for what it costs:
  - a person must own the account and hold its password, second factor, recovery codes and verified email, then hand
    them over when stepping back, where the App belongs to the organization;
  - the token is long-lived, renewed by hand before it expires or valid until a leak is noticed, where the App key
    produces tokens valid for one hour, created for each run;
  - the token acts as a collaborator with a role, on an account that can sign in, where the App only holds
    `contents: write` on the repositories it is installed on;
  - the GPG private key is one more secret, and the commits and tags look like those of a person instead of
    `maxgraph-release[bot]`.

  See [analysis 005](../analyses/005-automate-release-tagging.md#option-d-machine-user).
- **The App key as a secret of a `release` environment restricted to `main`.** It would keep the key away from
  workflows run on other branches, but environments are per repository, so the key would be copied into each
  repository using the App, the playground included.
- **Required reviewers on an environment, to restrict the launch.** An approval gate rather than a restriction: a
  user with the Write role can start a run that waits for a maintainer, and a maintainer releasing alone approves
  their own run, a click that brings nothing once the launch is restricted.
- **A role check written in the workflow**, reading `role_name` through the collaborator permission endpoint. It lives
  in the workflow, so a copy on a branch can drop it.
- **A tool handling the whole release.** Out of scope: only the part that is still manual is automated, as stated in
  [issue #664](https://github.com/maxGraph/maxGraph/issues/664).

## Consequences

### Positive

- Any maintainer can release, without the admin role and without editing a ruleset.
- The whole version handling lives in the workflow: the preparation pull request leaves the version alone.
- No window where `main` carries the released version: the release commit, the tag and the development commit follow
  each other within seconds, unless a step fails after the tag.
- The version commits are signed by GitHub.
- The App can neither delete nor move a tag, nor force-push or delete `main`.
- The tag workflows do not change, and a tag pushed by hand still starts them.

### Negative

- **The tag is no longer signed.** Today the tags are annotated, signed and "Verified". The trust now rests on the
  target commit, signed by GitHub and "Verified", and on the npm provenance the publication already produces.
  [Issue #664](https://github.com/maxGraph/maxGraph/issues/664) says the tag should be signed: this is accepted as a step back, since keeping it "Verified" needs a
  machine user, rejected in the alternatives.
- **`main` contradicts itself between the merge of the preparation pull request and the workflow run**: the changelog
  has the heading of the version while `package.json` still carries the development version. Running phase 2 right
  after the merge keeps the window short.

The points below are not new: they already existed with the manual release, such as a commit pushed to `main` without
a pull request or a tag that cannot be undone, or they move one of its risks to the App, since what a maintainer did by
bypassing the rulesets, the App and whoever holds its key can now do. They are listed so that the automation is not
mistaken for their cause, and so that what it changes about them is visible.

- **The release commit is not reviewed**, and the CI of the preparation pull request builds the development version,
  not the final one. The commit is generated, and the CI runs on it once on `main`.
- **The release date of the changelog is set in the pull request**, so it is wrong if phase 2 slips to another day.
- **The App private key becomes a secret to protect and rotate.**
- **The App can push to `main` without a pull request, and its key is readable from any branch of the selected
  repositories.** An organization secret cannot be bound to a branch, so anyone who can push a branch to these
  repositories can read the key, and so act as the App. It holds because every collaborator of the repository has the
  Maintain or Admin role. Granting the Write role to someone, here or on the playground, reopens this decision. The
  "scoped secrets" announced by GitHub on 2026-03-26, not released yet, would bind the secret to `main` and to the
  release workflow.
- **A tag cannot be undone.** A tag created on the wrong commit, or one whose push started no workflow, stays: nobody
  can delete it, short of an admin editing `tags - general`. The workflow validates the commit before tagging, and the
  tag creation was tested in the playground repository.
- **A pull request merged between the preparation and the launch forces to redo the preparation**, a new pull request
  updating the changelog. Releasing from an older commit is not offered: the release commit is created on the head of
  `main`, so the later pull request would be released without being in the changelog.
- **A failure after the tag leaves `main` on the released version**, for instance when a pull request is merged in
  between, until the workflow is re-run or the development version is set by hand through a pull request.

## Validation

The decision relied on two behaviours not observed in this exact setup. Both were confirmed on 2026-12-01 in the
playground repository, set up like this one, see [the analysis](../analyses/005-automate-release-tagging.md#validation-in-the-playground):

1. **A signed commit made by the App on a branch protected like `main`**, the App being a bypass actor. The commit,
   created with `planetscale/ghcommit-action`, which wraps the GitHub API calls that a signed commit of the App
   requires, landed on `main` and is "Verified". The same commit was refused when the branch moved since the head the
   workflow checked, which keeps a pull request merged during the run out of the release.
2. **A tag created with `POST /git/refs` and the App token starting the `on: push: tags` workflows.** The lightweight
   tag started them, with the App as actor. The fallback, the same tag pushed with `git push` and the App token, started
   them too, so it stays available.

The workflow execution protection was also tried: a policy allowing the Maintain role let the Maintain and Admin users
through, and stopped a launch by a role it did not allow, as described in the decision.
