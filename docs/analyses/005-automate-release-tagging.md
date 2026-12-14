# Analysis 005: Automate the creation of the release tag

- **Date**: 2026-11-24, version commits moved to the workflow and updated against the development version of `main` on
  2026-11-29, hypotheses tested in the playground repository on 2026-12-01
- **Written with**: Claude Code (Claude Opus 5.5)
- **Analysis basis**: commit `032365667d5670ceb31728aa2800c4e9134aa706` on `main`, after version 0.25.2. File
  references point to that commit. The repository settings (rulesets, environments) were read
  through the GitHub API on the same day, with an account having the admin role on the repository. The release process
  was read again at commit `a203b3c0afcde31cc6cd91b715ee6dd4a67dd4f1`, which gave `main` a development version
- **Question**: how can the manual part of a release (version update, commit, tag) be automated, so that it no longer
  needs a repository administrator, while keeping the release commit signed and the tag triggering the existing release
  workflows?
- **Related**: [ADR 0005](../adr/0005-automate-the-release-tag-with-a-github-app.md),
  [ADR 0004](../adr/0004-give-main-a-development-version.md) and
  [analysis 004](004-identify-development-versions.md) on the development version of `main`,
  [issue #664](https://github.com/maxGraph/maxGraph/issues/664), the
  [objective stated for the first release](https://github.com/maxGraph/maxGraph/issues/141#issuecomment-1323392317),
  [PR #650](https://github.com/maxGraph/maxGraph/pull/650) (`scripts/update-versions.mjs`), the
  [release how-to](../../packages/website/docs/development/release.md), the
  [playground repository](https://github.com/maxGraph/gh-actions-playground) where the hypotheses were tested

The analysis goes from the problem and its constraints, through two decisions, to their price, then to the design
and its validation:

1. the [current process](#current-process), the [target process](#target-process) in three phases, and the
   [repository settings](#repository-state-relevant-to-the-automation) the automation has to work with;
2. the first decision, [where the version commits go](#where-the-version-bump-goes): all in the workflow, created
   through the GitHub API so that they are signed;
3. the second decision, [how to create a tag that triggers the release workflows](#creating-a-tag-that-triggers-the-release-workflows):
   options A to D and [their comparison](#comparison-of-the-options), option B, a GitHub App, being chosen;
4. their price, [the tag signature](#what-is-lost-the-tag-signature);
5. the security of the launch: [who may launch the workflow and where the App credentials live](#restricting-the-launch-to-the-maintain-role);
6. the resulting [workflow outline](#workflow-outline), its [validation in the playground](#validation-in-the-playground),
   the [risks](#risks-and-points-to-verify), and the [action plan](#proposed-action-plan) with what is done.

## Summary

Recommendation: create the tag with **a GitHub App** ([option B](#option-b-github-app-token-lightweight-tag), compared
with the others in [Comparison of the options](#comparison-of-the-options)). The preparation pull request leaves the
version alone, and the workflow makes every version commit: the release commit, tagged, then the commit setting the next
development version, both created through the GitHub API so that they are signed. The launch is restricted to the
Maintain and Admin roles by a workflow execution protection of the repository. The client ID and private key of the App
are an organization variable and secret, shared with the playground repository used to test the setup. The one loss
compared with today is the signature of the tag itself, see
[What is lost: the tag signature](#what-is-lost-the-tag-signature).

## Current process

The release how-to describes it. Between two releases, `main` carries a development version, the next patch of the
latest release with the `-dev` suffix, such as `0.25.3-dev` after `0.25.2`, see
[ADR 0004](../adr/0004-give-main-a-development-version.md). The `prepare-release` skill deduces the previous release
from it, with `node scripts/versions.mjs previous-release`, and stops when it differs from the latest tag.

After the preparation (milestones, version choice, release notes, `CHANGELOG.md`, bundle size and test histories, size
budgets, done with the `prepare-release` skill), a maintainer:

1. runs `node scripts/update-versions.mjs <version>`, which replaces the development version by the released one in
   `packages/core/package.json`, the entry of `packages/core` in `package-lock.json`, and the `VERSION` constant of
   `packages/core/src/util/Constants.ts`,
2. makes a single commit `chore(release): prepare version <version>` with all the changes above,
3. creates an annotated tag `v<version>` on that commit,
4. runs `node scripts/update-versions.mjs --next-development`, which sets the next development version, and makes a
   second commit `chore(release): start the development of <next version>`,
5. adds a bypass for their account to the `default branch - require PR` and tag rulesets, pushes `main` with the two
   commits, then the tag, and removes the bypasses.

Editing a ruleset needs the admin role, which is what limits the number of people able to release.

The tag push starts two workflows, both on `push: tags: v*`:

- `.github/workflows/publish-npm-package.yml` publishes `@maxgraph/core` with npm trusted publishing (no token), after
  checking that the version of `packages/core/package.json` matches the tag, so that a tag on the development commit
  publishes nothing,
- `.github/workflows/create-github-release.yml` builds the examples and the website, then creates the **draft** GitHub
  release from the existing tag, with `ncipollo/release-action`. It does not create the tag.

The maintainer then finishes the GitHub release notes by hand or with the `prepare-release` skill.

Signatures today, read through the API:

| Object | Signed by | Verification |
|---|---|---|
| Release commits `bd728a2af` (0.25.2), `8fa78c2f2` (0.25.1) | the maintainer | `valid`, "Verified" |
| Annotated tags `v0.25.2`, `v0.25.1` | the maintainer | `valid`, "Verified" |
| Squash merges of pull requests, for instance `032365667` | GitHub (`web-flow`) | `valid`, "Verified" |

## Target process

| Phase | What | How |
|---|---|---|
| 1. Preparation | issues and milestones, punch line, release notes content, version choice, `CHANGELOG.md`, bundle size and test histories, size budgets | a regular pull request, reviewed and squash merged as usual, prepared with the `release` skill |
| 2. Publication | commit the released version, create the tag `v<version>` on that commit, which starts the npm publication and the draft GitHub release, then commit the next development version | a new `workflow_dispatch` workflow, launched by a maintainer with the version as input, by hand or through the `release` skill |
| 3. Finalization | finish and publish the GitHub release notes | by hand or with the `release` skill, as today |

The `release` skill is the current `prepare-release` skill, renamed since it covers the three phases rather than
the preparation only.

The changelog preparation stays manual, and the release mechanism is not replaced by a dedicated tool, as stated in
[issue #664](https://github.com/maxGraph/maxGraph/issues/664).

## Repository state relevant to the automation

### Rulesets

| Ruleset | Target | Rules | Bypass |
|---|---|---|---|
| `default branch - general` | `main` | no deletion, no force push | none |
| `default branch - require PR` | `main` | pull request required, squash merge only | yes |
| `tags - creation` | every tag (`~ALL`) | no creation | yes |
| `tags - general` | every tag (`~ALL`) | no update, no deletion, no force push | none |
| `Code Quality Copilot review for default branch` | `main` | disabled | none |

- The two tag rulesets come from a split made on 2026-11-24, during this analysis. A single `tags` ruleset held the
  four rules with the same bypass, so whoever could create a tag could also delete or move one. A bypass
  applies to a whole ruleset, so granting the creation alone needs a ruleset of its own, the same pattern as the two
  rulesets of `main`. Since the split, nobody can delete or move a tag, short of an admin editing `tags - general`.
- `default branch - require PR` requires **zero approvals** and no status check, and the repository enables
  auto-merge, so any actor allowed to merge can merge a pull request as soon as it is opened. The ruleset also sets
  `require_extra_approval_for_unattributed_changes`, a parameter not documented at the time of writing. Only squash
  merges are enabled on the repository. Read on 2026-11-29.
- No ruleset requires signed commits. The signature of the release commit is a project policy stated in
  [issue #664](https://github.com/maxGraph/maxGraph/issues/664), not something GitHub enforces.
- A GitHub App cannot be a team member, so an App has to be added to a bypass list as an actor of its own.
- The bypass lists are returned by the API only to an account with the admin role. With the maintain role,
  `bypass_actors` is `null`, which reads as "no bypass" although there is one.

### Other settings

- The default permission of the `GITHUB_TOKEN` is `read`, so every workflow declares its own permissions, as the
  existing ones already do.
- The `github-pages` environment is used by `generate-website.yml`.
- The `npm-publish` environment exists, but no workflow uses it: `publish-npm-package.yml` declares no `environment:`.
  [Issue #664](https://github.com/maxGraph/maxGraph/issues/664) still has a task to decide whether the npm publication is protected by such an environment.
- No GitHub App is dedicated to the release. It has to be created.

## Where the version bump goes

Two places were considered for the output of `update-versions.mjs`.

**In the preparation pull request**, the first choice of this analysis: the pull request carries the version along with
the changelog, the release stays a single reviewed commit, and the workflow only creates a tag, so it never writes to
`main`.

**In the workflow**, as [issue #664](https://github.com/maxGraph/maxGraph/issues/664) first described it, retained on 2026-11-29: the preparation pull request leaves the
version alone, and the workflow makes every version commit on `main`.

What settled it is the development version of `main`, decided in
[ADR 0004](../adr/0004-give-main-a-development-version.md) and carried by `main` since `0.25.3-dev`. Setting the next
one after each release is a write to `main` that the workflow has to make anyway, right after the tag: until it lands,
every build of `main` reports the released version again, and a pull request merged in that window is built with it. The
App then needs a bypass of `default branch - require PR` whatever happens to the release version, and the main argument
for the bump in the pull request, a workflow that never writes to `main`, is gone. Keeping both version changes in the
workflow puts the whole version handling in one place:

- the preparation pull request leaves the version alone: it changes `CHANGELOG.md`, the bundle size and test
  histories, and the size budgets of the examples;
- the workflow makes the release commit, with the released version, tags it, then makes the commit setting the next
  development version.

The cost, accepted:

- **`main` contradicts itself between the merge and the workflow run.** The changelog already has the heading of the
  version, while `package.json` and `Constants.ts` still carry the development version. Since that development version
  sorts below the release, a build made in that window is not mistaken for the released one.
- **The release commit is not reviewed.** It is generated by `update-versions.mjs`, so its content is predictable, and
  the CI runs on it after the push like on any commit of `main`. The CI of the preparation pull request builds the
  development version, not the final one.
- **The App can push to `main` without a pull request**, see
  [Where the App credentials live](#where-the-app-credentials-live-organization-secret-and-variable).

A gain in return: `main` never announces a version that is not published, since the release commit, the tag and the
development commit follow each other within seconds.

### Alternatives for the development commit

They were compared while the released version still went through the preparation pull request, when the development
commit was the only write of the workflow to `main`:

- **A pull request opened and merged by the workflow.** No bypass of `main`, the commit signed as a squash merge, the CI
  run on the pull request since it is opened with an App token (one opened with the `GITHUB_TOKEN` starts no workflow).
  It needs the `pull_requests: write` permission, a small addition while the ruleset requires no approval. It was the
  preferred option then; once the workflow makes the release commit, it needs the bypass anyway, and this option brings
  nothing more.
- **A pull request opened by hand**, by the maintainer or the `prepare-release` skill. No new permission, but the window
  with the released version on `main` lasts until the maintainer acts, and the step can be forgotten. A forgotten step
  is caught by the next preparation, whose check of the previous release fails. It stays the fallback when the workflow
  fails after the tag.
- **Two commits in the preparation pull request**, the released version then the development version, merged with a
  rebase merge, the tag going on the first one. It needs rebase merges, disabled on the repository and refused by the
  ruleset, and the CI of the pull request builds only its head, so the tagged commit is never built by it.

### Signed commits from a workflow

A commit pushed by a workflow with `git push` and an App token is unsigned, so both commits are created through the
GitHub API, which signs them. Two ways to do it:

- the GraphQL `createCommitOnBranch` mutation, called directly, with the content of each file encoded in base64;
- the [`planetscale/ghcommit-action`](https://github.com/planetscale/ghcommit-action) action, which detects the files
  modified during the workflow run and commits them with that same mutation, and returns the hash of the commit in its
  `commit-hash` output. It reads better than a hand-written GraphQL call, and is the one to use.

Both share the limits of the mutation: no file mode change, no symlink, and a failure when `main` moved since the
expected head. That last limit is welcome here: a pull request merged during the run makes the commit fail instead of
mixing with the release. The action passes the local `HEAD` as the expected head: its `ghcommit` tool runs
`git rev-parse HEAD` when no head is given, and a commit made after `main` moved was refused in the playground, see
[Validation in the playground](#validation-in-the-playground). The workflow syncs its checkout with `main` between the
two commits.
`stefanzweifel/git-auto-commit-action`, the best known action of this kind, does not fit: it commits with `git push`,
so the commit is unsigned unless a GPG key is configured, and a key of an App bot shows as "Unverified" anyway.

### Other consequences

- Another pull request may be merged between the preparation pull request and the workflow run. The workflow then
  refuses to run, and the preparation is redone, see [Workflow outline](#workflow-outline).
- The release date written in `CHANGELOG.md` is set in the pull request, so it is wrong if phase 2 is delayed to
  another day. The manual process has the same limit.

## Creating a tag that triggers the release workflows

### The `GITHUB_TOKEN` does not trigger workflows on push

Events created with the `GITHUB_TOKEN` do not start new workflow runs, to prevent loops, see
[Triggering a workflow from a workflow](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).
Two exceptions were added since: `workflow_dispatch` and `repository_dispatch` events
([changelog of 2022-09-08](https://github.blog/changelog/2022-09-08-github-actions-use-github_token-with-workflow_dispatch-and-repository_dispatch/)),
and pull requests created or updated by the token, whose runs wait for an approval
([changelog of 2026-06-11](https://github.blog/changelog/2026-06-11-bot-created-pull-requests-can-run-workflows-if-approved/)).
Nothing changed for pushes and tags: a tag created with the `GITHUB_TOKEN` starts neither
`publish-npm-package.yml` nor `create-github-release.yml`.

A GitHub App installation token or a personal access token does trigger them.

### Option A: `GITHUB_TOKEN` and explicit dispatch

The workflow creates the tag with the `GITHUB_TOKEN`, then runs `gh workflow run` on the two release workflows, which
need a `workflow_dispatch` trigger and must read the version from an input instead of `GITHUB_REF_NAME`.

- It needs no secret, but changes both release workflows.
- The `tags - creation` ruleset blocks tag creation for everybody outside its bypass list, and the GitHub Actions
  integration cannot be added to that list: GitHub answers
  `Actor GitHub Actions integration must be part of the ruleset source or owner organization`, as reported in
  [artifact-keeper/artifact-keeper#4071](https://github.com/artifact-keeper/artifact-keeper/issues/4071), not tested
  here. Even if it could, the bypass would cover every workflow of the repository holding `contents: write`, including
  one modified on a branch by any committer.

Rejected: the `GITHUB_TOKEN` cannot create the tag under the current tag rulesets, and the release workflows would no
longer react to a tag pushed by hand, which is the fallback when the automation fails.

### Option B: GitHub App token, lightweight tag

The workflow gets an installation token of the App with `actions/create-github-app-token`, then creates the ref:

```bash
gh api "repos/${GITHUB_REPOSITORY}/git/refs" -f ref="refs/tags/v${VERSION}" -f sha="${RELEASE_COMMIT_SHA}"
```

- The tag push starts the two existing workflows unchanged, and the GitHub release is still created by
  `create-github-release.yml` from the tag. No `gh release create` is involved.
- The App needs `contents: write` and a place in the bypass list of the `tags - creation` ruleset, to create the tag,
  and of `default branch - require PR`, to make the version commits, see
  [Where the version bump goes](#where-the-version-bump-goes). It can create a tag, not delete or move one.
- The tag is created by the bot user of the App, `<app-slug>[bot]`. There is nothing to configure: a GitHub App has no
  author or committer setting, its identity derives from its name.

#### Does a tag created through the API start the tag workflows?

This is the condition of the whole option: if a tag created through the REST API with an App token did not start
`on: push: tags` workflows, option B would be eliminated. No GitHub documentation states it for `POST /git/refs`
specifically. The documented rule is that only events created by the `GITHUB_TOKEN` are excluded, and observed
behaviour in other repositories agrees:

- **Tag created through the REST API with an App token, workflow started.** In `cloudquery/cloudquery`, the
  [`release_pr.yml`](https://github.com/cloudquery/cloudquery/blob/42276c7734daa1788c55746a9e311d13727398ba/.github/workflows/release_pr.yml#L20-L31)
  workflow runs `release-please-action` with an installation token of their App. release-please creates the tag server
  side, through the release creation endpoint
  ([`repos.createRelease` with `tag_name` and `target_commitish`](https://github.com/googleapis/release-please/blob/6118ca3dab83e5b27643da3fbe7bc9ad6fadf7dd/src/github-api.ts#L700-L709)),
  without any git push. The release `cli-v6.51.1` was published by `cloudquery-ci[bot]` at 2026-11-16 12:53:19 UTC,
  and two seconds later the
  [`release-cli` run](https://github.com/cloudquery/cloudquery/actions/runs/43870634011), whose workflow
  [triggers on `push: tags: cli-v*.*.*`](https://github.com/cloudquery/cloudquery/blob/42276c7734daa1788c55746a9e311d13727398ba/.github/workflows/release_cli.yml#L1-L5),
  started on that tag with `cloudquery-ci[bot]` as actor.
- **The same repository creates other tags with `POST /git/refs` and an App token**, in
  [`push_tags.yml`](https://github.com/cloudquery/cloudquery/blob/42276c7734daa1788c55746a9e311d13727398ba/.github/workflows/push_tags.yml#L28-L45),
  as do `wasm-bindgen/wasm-bindgen` and `grafana/grafana`. No run triggered by such a tag could be matched with its
  creation: the attempt found in `wasm-bindgen` failed and its tag was then pushed by a maintainer.
- **Tag pushed with `git push` and an App token, workflow started**: the fix merged in
  [camunda/connectors#6922](https://github.com/camunda/connectors/pull/6922), after a release tag pushed with the
  `GITHUB_TOKEN` had skipped a downstream workflow.
- One contrary statement was found: a design note in
  [artifact-keeper/artifact-keeper#4071](https://github.com/artifact-keeper/artifact-keeper/issues/4071) asserts that a
  ref created with `POST /git/refs` and an App token "fires none". It is an aside without a test or a run to support
  it, and the `cloudquery` run above contradicts it for a tag created server side by an App token.

Conclusion: a tag created through the REST API with an App token starts the tag workflows. This was observed on the
release endpoint in other repositories, then confirmed for `POST /git/refs` in the playground repository, as was the
fallback of a lightweight tag pushed with `git push` and the App token, the pattern observed in `camunda/connectors`,
see [Validation in the playground](#validation-in-the-playground).

The REST API stays the way to create the tag:

- the release commit is created through the API, so it is not in the checkout: a `git push` of the tag would first need
  a `git fetch` of that commit, while `POST /git/refs` takes its SHA from the `commit-hash` output of the action;
- the checkout keeps no git credentials (`persist-credentials: false`), the token only goes to `gh api`, as for the
  commits;
- the call fails when the tag already exists, while a push of an existing tag creates no event, which is easy to miss.

#### Annotated tag

An annotated tag is also possible through the API (`POST /git/tags`, then `POST /git/refs`). It adds a message and a
tagger, but GitHub does not sign tag objects created through the API, as far as could be found, so it brings nothing
over a lightweight tag for trust.

### Option C: GitHub App token, tag signed with a key of the bot

A GPG or SSH key stored as a secret lets the workflow run `git tag -s`. The tag is cryptographically signed and can be
checked locally with `git tag -v` once the public key is published. GitHub shows it "Unverified" anyway: the badge
requires the key to be registered on an account with a verified email matching the tagger, and a GitHub App bot has no
account where a key can be registered. A second secret for a signature nobody sees as valid.

### Option D: machine user

A machine account, a regular GitHub account used only by the automation, added to the bypass lists, with a personal
access token and a GPG key registered on its profile, gives a "Verified" signed tag, as today. Its token also triggers
the tag workflows, and its commits created through the GitHub API are signed by GitHub, like those of the App. The tag
signature is the only thing it brings over option B.

What it costs, compared with a GitHub App:

- **An account to own and secure.** GitHub requires a person to create a machine account and to be responsible for
  it. It has a password, a second factor, recovery codes and a verified email address, which the GPG key needs to be
  "Verified". Someone has to hold them, and hand them over when they step back from the project. An App belongs to the
  organization, and only its private key is a secret.
- **A long-lived token.** The workflow would use the personal access token as is. It is valid until it expires, so it
  must be renewed by hand before that date, or it never expires and stays usable for as long as nobody notices a leak.
  The App private key only produces installation tokens valid for one hour, created for each run.
- **Broader rights.** The token acts as a user who is a collaborator of the repository, with a role, and the account
  can sign in to the web interface. The App holds only the `contents: write` permission, on the repositories where it
  is installed, and cannot sign in.
- **A key to manage**: the GPG private key, a second secret given to the workflow.
- **A less visible actor.** Its commits and tags look like those of a person, where the App shows as
  `maxgraph-release[bot]`.

### Comparison of the options

| Option for creating the tag | Triggers the tag workflows | Tag signature | Ruleset bypass needed | Secrets |
|---|---|---|---|---|
| A. `GITHUB_TOKEN`, then explicit `workflow_dispatch` | no, both workflows must be dispatched | none | reported impossible, see [Option A](#option-a-github_token-and-explicit-dispatch) | none |
| **B. GitHub App token, lightweight tag through the REST API** | yes | none, the target commit is "Verified" | App on the `tags - creation` ruleset | App private key |
| C. GitHub App token, tag signed with a key of the bot | yes | signed, shown "Unverified" | App on the `tags - creation` ruleset | App private key, GPG or SSH key |
| D. Machine user with a PAT and a GPG key | yes | signed, "Verified" | user on the `tags - creation` ruleset | PAT to rotate, GPG key, an extra account |

## What is lost: the tag signature

Today the tags are annotated, signed by the maintainer and "Verified". With option B the tag is a lightweight ref,
without signature. The trust moves entirely to the target commit, which is the release commit created by the workflow
through the GitHub API, signed by GitHub and "Verified". [Issue #664](https://github.com/maxGraph/maxGraph/issues/664) states that the tag SHOULD be signed, so this is a
deliberate step back, accepted because only option D avoids it, at a cost out of proportion with the gain.

## Restricting the launch to the Maintain role

By default any user with write access can run a `workflow_dispatch` workflow. Two problems have to be solved: who may
launch the release, and who may get the App private key.

### Who may launch: a workflow execution protection

GitHub added **workflow execution protections** to Actions, announced in public preview on
[2026-06-18](https://github.blog/changelog/2026-06-18-control-who-and-what-triggers-github-actions-workflows/) and
[generally available since 2026-09-17](https://github.blog/changelog/2026-09-17-workflow-execution-protections-in-github-actions-generally-available)
for GitHub Enterprise, organizations and repositories. They
are allowlists built on the rulesets framework, configured under Settings, Actions, Policies, at the enterprise,
organization or repository level, see
[About Actions policies](https://docs.github.com/en/actions/concepts/about-actions-policies) and
[Control workflow execution](https://docs.github.com/en/actions/how-tos/administer/control-workflow-execution):

- an **actor rule** lists who may trigger workflows: individual users, repository roles (`Read`, `Maintain`, `Admin`),
  GitHub Apps, Copilot, Dependabot;
- an **event rule** lists the events allowed to start them, such as `workflow_dispatch`;
- a policy can target **specific workflow paths**, so it can cover the release workflow alone;
- a disallowed run fails with an error such as `Event 'workflow_dispatch' is not allowed to trigger Actions
  workflows`, according to the documentation, and an **Evaluate** mode reports what would be blocked without enforcing
  it.

The Policies section is available on `maxGraph/maxGraph`, checked in the repository settings on 2026-11-24. Repository
administrators can set a policy there.

A policy targeting the release workflow, allowing `workflow_dispatch` to the `Maintain` and `Admin` roles, is the launch
restriction. It is enforced by GitHub before the workflow runs, so it cannot be removed by editing the workflow on a
branch, unlike a check written in the workflow.

The documentation does not say whether a re-run is checked against the user who re-runs it.

Observed in the playground repository on 2026-12-01, see [Validation in the playground](#validation-in-the-playground):

- the policy does not hide or disable the launch: the "Run workflow" button stays available to every user able to
  launch a workflow, and the run is created;
- a run launched by a role the policy does not allow ends with the conclusion `startup_failure` and no job, so no step
  runs and no secret is read. The page of the run only says "This run likely failed because of a workflow file issue",
  without naming the policy, which matters when diagnosing a failed launch;
- a policy allowing the `Maintain` role also let a user with the `Admin` role through.

### Where the App credentials live: organization secret and variable

The client ID and the private key of the App are needed by this repository and by a playground repository of the
organization, where the tag creation is tested first. To keep a single copy of each, they are an **organization
variable** and an **organization secret**, whose access policy lists these two repositories only, see [Using secrets in
GitHub Actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets).

A `release` environment would have been the usual place for the key, since an environment secret is given only to the
jobs targeting the environment, and a deployment branch policy can restrict that to `main`. But environments exist only
per repository, so sharing the key that way means one copy per repository. No organization-level environment was found
in the GitHub documentation.

The price is the branch restriction. An organization secret cannot be limited to a branch or an environment: it is
given to every workflow run of the selected repositories, except those of pull requests from forks. Anyone who can push
a branch to these repositories can read the key, and so act as the App.

This is acceptable as long as the users who can push to these repositories are the users trusted to release:

- every collaborator of `maxGraph/maxGraph` has the Maintain or Admin role. Granting the Write role to someone gives
  them the key, so it reopens this decision;
- the playground repository must keep the same restriction, since its writers get the same key, and the App installed
  on both repositories can tag either of them.

The "scoped secrets" announced on 2026-03-26 in the
[GitHub Actions 2026 security roadmap](https://github.blog/news-insights/product-news/whats-coming-to-our-github-actions-2026-security-roadmap/)
would remove the trade-off: they bind a secret to repositories, branches or environments, and workflow paths. The
roadmap targeted a public preview within 3 to 6 months and general availability within 6 months, so by September 2026.
No release of the feature was found on 2026-11-24; once available, the organization secret should be bound to `main`
and to the release workflow.

The environment brings no role restriction of its own anyway: its secrets, variables and protection rules apply to the
jobs targeting it, whoever launched them.

### Alternatives rejected for the launch restriction

- **Required reviewers on the environment.** Up to six users or teams, here `repo-maintainers` and `repo-admins`, one
  of whom approves the job before it runs. This is an approval gate, not a launch restriction: a committer can start a
  run, which waits until a maintainer approves it. With the "Prevent self-review" option the person who launched the run
  cannot approve it, so a maintainer releasing alone needs it off and approves their own run, a click that brings
  nothing once the policy restricts the launch.
- **A role check in the workflow**, reading `role_name` from
  `GET /repos/{owner}/{repo}/collaborators/{username}/permission` for `github.triggering_actor`, and failing unless it
  is `maintain` or `admin`. It works with the `GITHUB_TOKEN`, but lives in the workflow, so a committer can remove it
  from a copy on a branch. `gh` has no command for it. Marketplace actions exist, but the one checked,
  `prince-chrismc/check-actor-permissions-action`, compares the legacy `permission` field (`none`, `read`, `write`,
  `admin`), in which the Maintain role reads as `write`, so it cannot tell a maintainer from a committer.

## Workflow outline

Trigger `workflow_dispatch`, input `version` (for instance `0.26.0`, without the `v` prefix). A `concurrency` group,
without cancellation of the run in progress, keeps two launches from running at the same time: both would otherwise
find no tag and start the release. A launch on another branch than `main` stops at once: the run would use the workflow
file of that branch.

Before it starts, the workflow execution protection rejects a launch by a user without the Maintain or Admin role.

1. **One job**, reading the client ID and the private key of the App from the organization variable and secret:
   1. check out `main` with its whole history and its tags (`fetch-depth: 0`), which the checks on tags need,
   2. validate the input: a released version `X.Y.Z` only. `update-versions.mjs` accepts a pre-release such as
      `0.26.0-rc.1`, but `--next-development` refuses it, so step 9 would fail after the tag,
   3. check that the head of `main` is the preparation commit: its subject starts with
      `chore(release): prepare version <version>`, otherwise fail, so that a pull request merged in between is never
      released by mistake. "Starts with", since the squash merge appends ` (#N)` to the title of the pull request,
   4. check that `CHANGELOG.md` has a `## <version>` heading,
   5. check that the version of `packages/core/package.json` is a development version that the input does not go below,
      `0.26.0` or above for `0.26.0-dev`, and that the release it follows, given by
      `node scripts/versions.mjs previous-release`, matches the latest tag, given by `git describe --tags --abbrev=0`
      as the `prepare-release` skill does. `--tags` is needed: the new tags are lightweight, and `git describe` ignores
      them without it,
   6. get the App installation token with `actions/create-github-app-token`, which takes the client ID of the App, its
      `app-id` input being deprecated,
   7. run `update-versions.mjs <version>` and create the **release commit** `chore(release): <version>` on `main` with
      `planetscale/ghcommit-action`, keeping its `commit-hash` output. The commit must have the head checked in step 3
      as parent, so that a pull request merged during the run makes it fail instead of being released, see
      [Risks and points to verify](#risks-and-points-to-verify). The action receives a token able to bypass the
      rulesets, so it is pinned to a full commit SHA,
   8. create `refs/tags/v<version>` on the release commit through the REST API,
   9. sync the checkout with `main`, run `update-versions.mjs --next-development`, and create the
      **development commit** `chore(release): start the development of <next version> [skip ci]`.
   10. check that the tag started a run of `publish-npm-package.yml` and of `create-github-release.yml`, as the
      playground test did, and link both runs in the summary of the run. It comes after the development commit, so
      that `main` does not stay on the released version. A missing run gives a warning asking to check by hand, not a
      failure: the release is done by then, and GitHub may only be slow or having an incident.

The tag is the step that cannot be undone, so it comes before the development commit, never after it.

**Only the release commit starts the workflows of `main`.** Both commits are pushed seconds apart and change only the
version, so building both brings nothing, and the website deployment of the second would cancel the first one. The
`[skip ci]` marker goes on the development commit, never on the release commit: the tag points to the release commit,
and GitHub would then skip the workflows started by the tag push as well. So the website is deployed from the release
commit, and shows the released version until the next merge.

**Re-run after a partial failure.** Before the checks of steps 3 to 5, which a partial run makes fail, the workflow
reads what a previous run already did, and resumes:

- the tag `v<version>` exists on a commit `chore(release): <version>` that is an ancestor of `main`, and
  `packages/core/package.json` on `main` still carries `<version>`: step 9 failed, for instance because a pull request
  was merged in between. Only step 9 runs. A tag on any other commit stops the run, since its tag workflows would not
  publish this release;
- `main` has a commit `chore(release): <version>` carrying `<version>`, the tag does not exist, and `main` still
  carries `<version>`: step 8 failed. The run resumes at step 8 on that commit, then runs step 9. When `main` moved on
  to a development version, the tag of a past release is missing, and the run stops rather than publish that commit
  again.

The tag existing while `main` no longer carries `<version>` means the version is released: the run stops. Any other
state goes through every check. The development commit can also be made by hand through a pull request.

No loop guard is needed: the workflow is launched by hand only, and its commits start the usual workflows of `main`
(`build.yml`, `generate-website.yml`), not itself.

**No input to start from another commit.** When a pull request was merged after the preparation one, step 3 fails and
the preparation is redone: a pull request updating the changelog, whose squash merge becomes the new preparation
commit. An input naming the preparation commit would not help: the API creates the release commit on the head of
`main`, so the later pull request would be released anyway, without being in the changelog.

## Validation in the playground

The hypotheses the option relies on were tested on 2026-12-01 in the
[`gh-actions-playground`](https://github.com/maxGraph/gh-actions-playground) repository of the organization. It carries the same
team access and the same rulesets as this repository, and the `maxgraph-release` App, installed there, is a bypass
actor of its `tags - creation` and `default branch - require PR` rulesets. The client ID and private key of the App are
an organization variable and secret restricted to that repository. A workflow execution protection allows the launch of
its workflows to the `Maintain` role. The
[test workflow](https://github.com/maxGraph/gh-actions-playground/blob/798371fc8dd34c5f18a24837b20eee2e4830e6f1/.github/workflows/test-release-hypotheses.yml) runs one test per launch, and an
`On tag` workflow, triggered by `push: tags: v*`, stands for the release workflows: it only logs who started it.

| Test | Result | Run |
|---|---|---|
| Commit through the API with `planetscale/ghcommit-action` on the protected `main` | created by `maxgraph-release[bot]`, committer `GitHub`, "Verified" | [46619907304](https://github.com/maxGraph/gh-actions-playground/actions/runs/46619907304) |
| The same commit after `main` moved since the checkout | refused: `Expected branch to point to "<checkout head>" but it did not` | [46620252220](https://github.com/maxGraph/gh-actions-playground/actions/runs/46620252220) |
| Lightweight tag `v0.0.1` created with `POST /git/refs` | `On tag` started on `push`, actor `maxgraph-release[bot]` | [46620427470](https://github.com/maxGraph/gh-actions-playground/actions/runs/46620427470) |
| Lightweight tag `v0.0.2` pushed with `git push` and the App token | `On tag` started on `push`, actor `maxgraph-release[bot]` | [46621590105](https://github.com/maxGraph/gh-actions-playground/actions/runs/46621590105) |
| Launch by a `Maintain` user while the policy allowed `Admin` only | `startup_failure`, no job | [46618336056](https://github.com/maxGraph/gh-actions-playground/actions/runs/46618336056) |

The commit tests were launched by a user with the `Maintain` role and the `git push` test by a user with the `Admin`
role, both allowed by the policy. The commit made through the contents API to move `main` during the second test was
also created by the App and "Verified".

Two details met on the way:

- `planetscale/ghcommit-action` fails on a file in a new untracked folder, since `git status` reports the folder, which
  the action then reads as a file. The release only changes tracked files, so it does not meet this case.
- A lightweight tag has no tagger: its page on GitHub shows the author and committer of its commit, not who created
  the tag. The actor of the run it started is the reliable trace.

## Risks and points to verify

- **A tag that started nothing cannot be recovered.** A tag created with `POST /git/refs` by the App starts the tag
  workflows, confirmed in the playground, see [Validation in the playground](#validation-in-the-playground). Should
  GitHub change that behaviour, pushing a tag that already exists creates no event, and `tags - general` forbids
  deleting it to push it again. The release would then go through a new version, or an admin would edit
  `tags - general` for the time of the fix. The setup of this repository is therefore checked against the playground
  before the first release.
- **`planetscale/ghcommit-action` must keep creating the commit on the head of the checkout.** That is what keeps a
  pull request merged during the run out of the release, confirmed in the playground. The action is pinned to a commit
  SHA, so a new version is checked before it is adopted; if one read the remote branch instead, the workflow would
  call the mutation directly with the head of step 3.
- **The `tags - creation` ruleset blocks every tag creation, and `default branch - require PR` every direct commit to
  `main`.** The App must be in both bypass lists, otherwise the API calls are rejected.
- **A blocked launch ends in `startup_failure`** with a message that does not name the policy, so the release how-to
  says so.
- **The App key is the sensitive asset.** It grants `contents: write` on the repositories where the App is installed,
  and bypasses the `tags - creation` and `default branch - require PR` rulesets, so whoever holds it can push any
  commit to `main` and tag any commit to get it published to npm, although not delete or move an existing tag, nor
  force-push `main`, `default branch - general` having no bypass. As an organization secret it is readable from any
  branch of the selected repositories, see
  [Where the App credentials live](#where-the-app-credentials-live-organization-secret-and-variable). Keep the App
  installation and the secret access policy limited to this repository and the playground, and the Write role on both
  limited to the users trusted to release.
- **Partial failure.** If the npm publication fails after the tag is created, the fallback of the release how-to still
  applies (manual `npm publish` from the tag). A tag created on the wrong commit cannot be deleted, `tags - general`
  having no bypass, which is why the workflow validates the commit before creating it.

## Recommendation

Implement option B, with every version commit made by the workflow through the GitHub API, a workflow execution
protection allowing only the Maintain and Admin roles to launch the release workflow, and the client ID and private key
of the App as an organization variable and secret restricted to this repository and the playground. Accept the loss of
the tag signature, the trust being carried by the "Verified" release commit.

## Proposed action plan

Each step is useful on its own.

1. Record the decision in an ADR that links to this analysis. Done: ADR 0005, accepted on 2026-12-08.
2. Confirm the hypotheses in a playground repository of the `maxGraph` organization. Done on 2026-12-01, see
   [Validation in the playground](#validation-in-the-playground).
3. Set the App up for this repository. The `maxgraph-release` App, with the `contents: write` permission only, is
   installed on the playground, and its client ID and private key are an organization variable and secret restricted
   to the playground. Install it on this repository, add this repository to the access policy of the variable and the
   secret, and add the App to the bypass lists of the `tags - creation` and `default branch - require PR` rulesets.
   Done on 2026-12-02.
4. Add a workflow execution protection allowing `workflow_dispatch` on the release workflow to the `Maintain` and
   `Admin` roles only. Done on 2026-12-02, active from the start: before the workflow exists, an Evaluate mode has
   nothing to report, and the same policy was already validated in the playground.
5. Add the workflow, with every action pinned to a full commit SHA. Done on 2026-12-08.
6. Update the release how-to: the preparation pull request leaves the version alone, and the workflow launch
   replaces the two runs of `update-versions.mjs`, the two manual commits, the tag and the ruleset edits. Fix on the way
   the link of the npm publication workflow, which still points to the `maxgraph-integration-examples` repository.
   State that the title of the preparation pull request starts with `chore(release): prepare version <version>`: the
   workflow identifies the preparation commit by it. Done on 2026-12-08, the page now presents the three phases.
7. Rename the `prepare-release` skill to `release`, since it covers the three phases, and update it:
   - phase 1: it prepares a pull request titled `chore(release): prepare version <version>`, without the version bump,
     instead of leaving its changes uncommitted on `main` for the manual release commit. Its check of the previous
     release against the development version stays;
   - phase 2, new: once the pull request is merged, it launches the release workflow with the version and follows the
     run until the tag and the development commit exist;
   - phase 3: it finalizes the GitHub draft release, as today, then renames the announcement discussion and says
     which discussion to unpin and pin, since the API offers no pin mutation.

   Update the references to the old name: the release how-to, the `core-test-history` skill, the bundle sizes scripts
   and README, `create-github-release.yml`, `.gitignore` and `docs/release-history/README.md`. The ADRs and analyses
   keep it where they describe the process at the time they were written. Done on 2026-12-08, the skill is split into
   one file per phase.
8. Settle the task of [issue #664](https://github.com/maxGraph/maxGraph/issues/664) on protecting the npm
   publication with an environment: either bind the npm trusted publisher to the `npm-publish` environment and declare
   it in `publish-npm-package.yml`, which would gate the publication on GitHub's side whatever workflow file the tag
   carries, or delete that environment, which no workflow uses.
9. When GitHub ships scoped secrets, bind the organization secret to `main` and to the release workflow.

## Method and limits

- The repository settings were read through the GitHub REST API: rulesets with their bypass lists, environments, the
  verification of the latest tags and release commits. The state of the organization (organization
  rulesets, organization secrets) was not read, it needs the `admin:org` scope.
- The behaviour of GitHub (commits signed when created through the API, no signature for tag objects created through
  the API, events not created by the `GITHUB_TOKEN`) comes from the GitHub documentation and changelogs linked above.
- Whether an API-created tag starts the tag workflows was first established from the workflow runs of public
  repositories, read through the GitHub API on 2026-11-24, then tested in the playground repository on 2026-12-01.
- The refusal of the GitHub Actions integration as a ruleset bypass actor is reported by a third party and was not
  reproduced.
- The repository roles were read through the collaborators endpoint on 2026-11-24.
- The workflow execution protections are described from the GitHub changelog and documentation, and a policy was
  tried in the playground repository on 2026-12-01, then created on this repository on 2026-12-02.
- Statements marked "as far as could be found" or "not verified" were not tested.
- The hypotheses were tested in the playground repository only, whose setup mirrors this one. On this repository, the
  workflow checks were simulated locally, and the workflow has not run before the first release that uses it.
