# ADR 0004: Give `main` a development version between releases

- **Status**: Accepted
- **Date**: 2026-11-29
- **Scope**: the version of `@maxgraph/core` on `main` (`packages/core/package.json`, `package-lock.json`, the
  `VERSION` constant of `packages/core/src/util/Constants.ts`), `scripts/update-versions.mjs`,
  `publish-npm-package.yml`, the [release how-to](../../packages/website/docs/development/release.md) and the
  `prepare-release` skill
- **Analysis basis**: commit `032365667d5670ceb31728aa2800c4e9134aa706`, after version 0.25.2
- **Related**: [analysis 004](../analyses/004-identify-development-versions.md), which holds the practices of other
  projects and the details of every option,
  [maxgraph-integration-examples#317](https://github.com/maxGraph/maxgraph-integration-examples/issues/317)

## Context

The version is changed only at release time, so between two releases `main` carries the version of the previous
release. A build of `main` cannot be told apart from that release:

- the examples of this repository and the projects of `maxgraph-integration-examples` display the version of maxGraph
  in their page, the same for a build with the release and a build with the development code, so a behaviour observed
  on a page is easily attributed to the wrong version;
- the CI of the integration examples cannot check that it installed the development build rather than the registry
  package, although the sizes it prints feed the release notes.

Deducing the origin from the installation in each project, instead of from the version, was rejected as too cumbersome.

## Decision

**After each release, `main` carries the next patch version with a `-dev` suffix**, whatever the kind of the release:
`0.25.0` is followed by `0.25.1-dev`, `0.26.0` by `0.26.1-dev`. This is the scheme of Node.js.

- **Next patch, not next minor.** The rule never depends on the next release: every release, patch included, moves
  `main` to a new version above it. A development version may never be released, `0.25.1-dev` being followed by
  `0.26.0`: it identifies a build of `main`, it does not announce the next release.
- **The `-dev` suffix**, the most explicit: it says what the build is. A pre-release sorts below its release in
  Semantic Versioning, so `0.25.1-dev` sorts after `0.25.0` and before both `0.25.1` and `0.26.0`.
- **The development version is set by a second commit**, made by the maintainer after the release commit, and pushed
  together with it and the tag during the same bypass of the ruleset of `main`. The tag stays on the release commit, so
  the tag workflows publish the released version, unchanged.
- **The previous release is deduced from the development version and confirmed by the latest tag.** The
  `prepare-release` skill compares the two and stops on a mismatch, which also catches a development version
  forgotten after a release.
- **A script computes the development version** and its inverse, reusing `update-versions.mjs`, with tests run by the
  test runner of Node.js and no new dependency.
- **`publish-npm-package.yml` checks that the version of `package.json` matches the tag**, so that a tag pushed on a
  development commit publishes nothing.
- **Development builds are not published to npm.** Nothing needs them, so the version carries no counter or date.
- **Transition**: the same change updates the release how-to and the skill, and sets `0.25.3-dev` on `main`, as if
  the procedure had been applied at the release of `0.25.2`.

## Alternatives considered

- **Next minor plus `-dev`**, the scheme of TypeScript and Prettier. It guesses the next release more often, most
  maxGraph releases being minor ones, but after a patch released from `main` the development version would not change.
  Prettier needs a dedicated branch of its release script for that case.
- **`-pre`**, the suffix of Node.js. It sorts the same way, but reads as the generic "pre-release" of Semantic
  Versioning.
- **A suffix on the released version**, `0.25.0-post`, as bpmn-visualization does. It sorts before the release it
  follows.
- **A suffix added only when publishing**, as React and typescript-eslint do. Nothing to commit after a release, but a
  local build of `main`, which is what the examples run, still reports the released version.
- **A version derived from the Git tags at build time**, as setuptools_scm or Gradle plugins do. npm has no support for
  it: the version would have to be injected into `package.json` and `Constants.ts` before packing, and every build
  would need the Git history.

## Consequences

### Positive

- A build of `main` reports a version of its own, in the examples, in the integration examples and in their CI.
- The development version always sorts between the release it follows and the next one.
- The check of the previous release makes a forgotten development version visible at the next preparation.

### Negative

- **One more commit per release**, made and pushed by hand along with the release commit and the tag.
- **The tag no longer points to the head of `main`** right after the release, so it has to be created on the release
  commit explicitly.
- **Two development builds carry the same version.** Accepted, since none is published.
