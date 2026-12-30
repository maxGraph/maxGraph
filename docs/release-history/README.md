# Release history

Measures recorded at each release of `maxGraph`, to follow their evolution across versions:

- [Bundle size of the examples](#bundle-size-of-the-examples)
- [Tests and coverage of the core package](#tests-and-coverage-of-the-core-package)

## Bundle size of the examples

History of the bundle size of the examples, one file per repository:

- [`maxgraph-examples.csv`](./maxgraph-examples.csv): the examples of this repository (`packages/js-example*` and
  `packages/ts-example*`).
- [`maxgraph-integration-examples.csv`](./maxgraph-integration-examples.csv): the projects of the
  [maxgraph-integration-examples](https://github.com/maxGraph/maxgraph-integration-examples) repository, built with the
  same version of `@maxgraph/core`.

They are the source of the bundle size section of the release notes, when a release has one. Check them to see how a
change affects the size of an application compared to previous versions.

### Format

- One row per version, in the `Version` column. One column per example.
- Sizes are in kB of minified JavaScript, as computed by the `build-all-examples.bash` script of each repository: the
  size in bytes divided by 1000 (not 1024), the same unit as the build output of Vite and rsbuild.
- `-` means that the example did not exist yet at this version, or was not measured.
- A row whose version carries a suffix, such as `0.24.0 (vite v8)`, gives the sizes of that version after a change of
  the build tooling (bundler upgrade). It tells the effect of the tooling apart from the effect of the changes in
  `maxGraph`.

### What the sizes measure

The two repositories do not measure the same thing:

- **maxGraph repository**: the size of the largest JavaScript file of the example. For the examples built with webpack
  (`js-example*`), it is the whole application. For the examples built with Vite (`ts-example*`), it is the chunk that
  contains `maxGraph` only, not the rest of the application.
- **maxgraph-integration-examples repository**: the sum of all the JavaScript files of the project, so the whole
  application, whatever the bundler. Some bundlers, like Farm, split the code into several chunks. For rsbuild, the
  `index.*.js` file is excluded, since it only contains the HTML generation and the application initialization.

The bundlers of the examples are not tuned, they mainly use their default configuration.

### Where the sizes come from

The history was initialized from the values tracked by the maintainers in a spreadsheet.

For a new version, the sizes are read from the CI logs, where both scripts print a CSV of the sizes:

- maxGraph: the `build_examples (ubuntu-24.04) / build` job of the `build.yml` workflow, on the `main` branch.
- maxgraph-integration-examples: the `build_projects (development)` job of the `check-typescript-projects.yml` workflow,
  which builds the projects against the `main` branch of `maxGraph`.

The columns use the names printed by the CI, which are the directory names of the examples, so the CSV output of the CI
maps directly to them.

### Notes on some versions

Only the values that need an explanation are commented here. A version that is not listed needs no comment.

#### maxGraph repository

- **0.22.0**: the decrease of the `ts-example*` sizes may come in part from the upgrade of Vite from 6.3.5 to 7.2.1
  ([#941](https://github.com/maxGraph/maxGraph/pull/941)), through a more efficient tree-shaking or minification. This
  has not been verified.
- **0.24.0 (vite v8 / webpack 5.109)**: the sizes of 0.24.0 with the tooling upgrades made during the 0.25.0
  development, to tell their effect apart from the changes in `maxGraph`.
  - `ts-example*`: measured in the PR upgrading Vite from 7.3.3 to 8.2.1
    ([#1126](https://github.com/maxGraph/maxGraph/pull/1126)). Vite 8 replaces Rollup and esbuild with Rolldown and
    Oxc, so the bundler and the minifier both changed, which explains the decrease.
  - `js-example*`: extrapolated, not measured. The PR upgrading webpack to 5.109.2
    ([#1138](https://github.com/maxGraph/maxGraph/pull/1138)) measured the decrease on the `main` branch
    ([review](https://github.com/maxGraph/maxGraph/pull/1138#pullrequestreview-4897682937)), and that decrease is
    subtracted from the 0.24.0 values. For instance `js-example`: 468.70 - (468.90 - 466.80) = 466.60.

#### maxgraph-integration-examples repository

- **0.24.0 (vite v8)**: the sizes of 0.24.0 after the upgrade of Vite from 7.3.2 to 8.2.1
  ([maxgraph-integration-examples#307](https://github.com/maxGraph/maxgraph-integration-examples/pull/307)). Only the
  projects built with Vite change (`lit-ts` and `vitejs-ts`). As in the maxGraph repository, Vite 8 replaces Rollup and
  esbuild with Rolldown and Oxc, so the bundler and the minifier both changed, which explains the decrease.
- **0.24.0 (vite v8 / parcel 2.16.4 / rsbuild 2.1)**: the sizes of 0.24.0 after the development dependencies upgrade
  that followed the Vite one
  ([maxgraph-integration-examples#309](https://github.com/maxGraph/maxgraph-integration-examples/pull/309)): parcel
  2.16.3 to 2.16.4, rsbuild 1.7.2 to 2.1.10, rollup 4.55.1 to 4.62.4 and `@rollup/plugin-terser` 0.4.4 to 1.0.0.
  Measured by the `build_projects (release)` job of the `check-typescript-projects.yml` workflow, which builds the
  projects with the released 0.24.0 and the current tooling. The `parcel-ts` size grows by about 10 kB.
- **0.25.0 (vite 8.3 / rsbuild 2.2)**: the sizes of 0.25.0 after the development dependencies upgrade
  ([maxgraph-integration-examples#322](https://github.com/maxGraph/maxgraph-integration-examples/pull/322)): Vite 8.2.1
  to 8.3.4, rsbuild 2.1.10 to 2.2.12 and rollup 4.62.4 to 4.64.5. Measured by the `build_projects (release)` job of the
  `check-typescript-projects.yml` workflow. Only `rsbuild-ts` changes noticeably, by -0.35 kB.
- **0.25.3 (vite 8.4 / rsbuild 2.3 / ES2020)**: the sizes of 0.25.3 after the changes made in the integration
  repository since its release. Measured by the `build_projects (release)` job of the `check-typescript-projects.yml`
  workflow.
  - The development dependencies upgrade
    ([maxgraph-integration-examples#342](https://github.com/maxGraph/maxgraph-integration-examples/pull/342)): Vite 8.3.4
    to 8.4.4, rsbuild 2.2.12 to 2.3.10 and rollup 4.64.5 to 4.71.0. `rsbuild-ts` shrinks by about 2 kB, `lit-ts` by
    about 0.3 kB, `parcel-ts` and `vitejs-ts` by about 0.1 kB.
  - The projects now target ES2020
    ([maxgraph-integration-examples#343](https://github.com/maxGraph/maxgraph-integration-examples/pull/343)), which adds
    about 0.3 kB to the shared code of the examples. `rsbuild-ts` does not show it, since its `index.*.js` file is
    excluded from the measure. This offsets the decrease of `lit-ts`, `parcel-ts` and `vitejs-ts`.
  - The `webpack-ts` project, built with webpack 5, is new
    ([maxgraph-integration-examples#349](https://github.com/maxGraph/maxgraph-integration-examples/pull/349)).

## Tests and coverage of the core package

History of the number of tests of `packages/core` and of their coverage, in
[`core-tests.csv`](./core-tests.csv). It follows how the test effort evolves across versions.

### Format

- One row per measure, oldest first. Most rows are releases, a few are intermediate measures taken during the
  development (pull requests, development branch) that are kept for the history.
- `Date`: `YYYY-MM-DD`. For a release, the date of its git tag.
- `Description`: `v<version>` for a release, such as `v0.25.2`, a free text otherwise.
- `TestSuites` and `Tests`: the totals reported by Jest. The runs are expected to pass, so only the totals are stored.
- `<Metric>Covered` and `<Metric>Total` for `Statements`, `Branches`, `Functions` and `Lines`: the two numbers of the
  Jest coverage summary, such as `12418/24043` for `Statements : 51.64% ( 12418/24043 )`. The percentage is not stored,
  it is the ratio of the two.
- An empty cell means that the value was not measured. Most intermediate measures only recorded the number of tests.

### Where the values come from

Each value is the summary printed by `npm test -w packages/core -- --coverage`, with the Node version of the `.nvmrc`
of the measured code:

- a new release is measured during its preparation, on the commit the release is made from, before the tag exists;
- an intermediate measure runs on the pull request or the development branch it describes, at the date of the row.

- The rows before `v0.25.0` that are releases were measured afterwards, by running the tests again on each release tag.
- The intermediate measures and the rows from `v0.25.0` were recorded by the maintainers when they were taken.
- New releases are added by the `core-test-history` skill, which the `release` skill calls.

### Notes on some versions

Only the values that need an explanation are commented here.

- **v0.13.1**: the tests move from `ts-jest` to `@swc/jest`, and the coverage is computed on the code the transformer
  emits. The statement, function and line totals drop (by 178, 149 and 379), much more than the source changes of the
  release explain (24 lines removed in net), so the transformer is the likely cause. The statement and line
  percentages lose 1 to 1.6 points, while the function percentage gains 0.7 point, its total shrinking more than its
  covered count.
- **v0.21.0**: the branch total grows by about a quarter (12 250 to 15 469) while the other totals stay flat. The cause
  was not investigated: the jest configuration gained a `moduleNameMapper` and test dependencies were upgraded in that
  release. Branch percentages before and after this version are not comparable.
- **v0.2.0 to v0.4.1**: measured again with today's versions of the test dependencies within the ranges of the time,
  since these versions have no lockfile.
