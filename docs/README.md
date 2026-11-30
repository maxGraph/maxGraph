# Repository documentation

This directory holds the documentation intended for the maintainers and contributors of `maxGraph`. The documentation
for the users of the library is on the [maxGraph website](https://maxgraph.github.io/maxGraph).

## Architecture Decision Records

Structural decisions that cannot be inferred from the code alone are recorded in [`adr`](./adr/README.md): why a member
lives where it lives, why an obvious refactoring was set aside, and which constraint blocks a given change.

Start there before proposing a change to the `Graph` class hierarchy, the mixins or the plugins.

## Analyses

Analyses made before a decision are recorded in [`analyses`](./analyses/README.md): whether a change is feasible, what
it would gain, for instance in bundle size, what it would cost, and what it would break.

Check there whether a change you are considering has already been evaluated.

## Release history

Measures taken at each release are recorded in [`release-history`](./release-history/README.md):

- Bundle size of the examples
- Tests and coverage of the core package
