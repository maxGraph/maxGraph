# Publication: launch the release workflow

The `Release` workflow (`.github/workflows/release.yml`) creates the release commit, the tag `v<target>` and the
development commit, all signed by GitHub, then checks that the tag started the workflows publishing the package and
creating the draft GitHub release. See the "Phase 2: Publication" section of the release how-to.

1. **Show what will be released**: the head of `origin/main`, the preparation commit found in
   [step 0](SKILL.md#0-find-where-the-release-stands), or the release commit when a previous run stopped after it.
2. **Check that every pull request of the release has at least one label**, the preparation one included. The
   `Create GitHub release` workflow sorts the pull requests by label to generate the list of changes
   (`.github/release.yml`), and one without any label ends up in "Other Changes". List them with their labels, where
   `<previous>` is the release before `<target>`:

   ```bash
   git log --format=%s v<previous>..origin/main | sed -nE 's/.*\(#([0-9]+)\)$/\1/p' \
     | xargs -P 8 -I{} gh pr view {} -R maxGraph/maxGraph --json number,title,labels \
       -q '"#\(.number)\t[\([.labels[].name] | join(", "))]\t\(.title)"'
   ```

   The command must print one line per number found in the commits: read again the ones missing after an error. When
   every pull request has a label, say so and go on without asking anything. Otherwise:
   - Ask the label of each pull request without any, one single-select question per pull request, with the
     [menu rules](SKILL.md#core-rules). Put the proposal first, marked `(Recommended)`, then the other plausible labels
     and `Leave it without label`. Derive the proposal from the type of the title, and check it against the changed
     files: `feat` gives `enhancement`, `fix` gives `bug`, `docs` gives `documentation`, `refactor` gives `refactor`,
     and `chore`, `ci`, `build`, `test` and `style` give `chore`. A change of the configuration of AI agents only
     (`AGENTS.md`, `CLAUDE.md`, `.claude/`) is a `chore`, even when its type is `docs`. For any other type, such as
     `perf`, propose the category matching what the change brings to the users.
   - Apply only the labels chosen, after running `gh-sync-with-git` from the repository when it is available:
     `gh pr edit <N> -R maxGraph/maxGraph --add-label <label>`.
   - Run the check again and report the result. Do not go on to the next step while a pull request has no label, unless
     the user chose to leave it so.
3. **Ask** with a menu whether to launch the workflow, saying that the tag publishes the package to npm and cannot be
   deleted.
4. **Launch** it, then find its run, titled `Release <target>`. `gh workflow run` returns before the run exists, so
   the latest run may still be a previous one: keep the id of the latest run before launching, since run ids only
   grow, and list again every 5 seconds until a newer run shows up. This does not depend on the local clock. After 2
   minutes, stop polling, show the 3 latest runs with their creation time and ask the user which one to follow.

   ```bash
   previous_id=$(gh run list -R maxGraph/maxGraph --workflow release.yml --limit 1 \
     --json databaseId --jq '.[0].databaseId // 0')
   gh workflow run release.yml -R maxGraph/maxGraph --ref main -f version=<target>
   gh run list -R maxGraph/maxGraph --workflow release.yml --event workflow_dispatch --limit 5 \
     --json databaseId,url,status,createdAt,displayTitle \
     --jq "[.[] | select(.databaseId > ${previous_id:-0} and .displayTitle == \"Release <target>\")][0] // empty"
   ```

5. **Follow** it with `gh run watch <run id> -R maxGraph/maxGraph --exit-status`, run in the background, and report its
   URL at once.
   - **`startup_failure`, without any job**: the user is not allowed to launch the workflow, see the how-to. Stop.
   - **Failure**: show the failing step and its error, `gh run view <run id> -R maxGraph/maxGraph --log-failed`, match
     it with the "When the workflow fails" section of the how-to, and say what to do. Offer to launch the workflow
     again only once the cause is fixed: a new run resumes where the failed one stopped.
   - **Success**: `gh run view <run id> -R maxGraph/maxGraph` lists the notices of the run: the commits, the tag, and
     the runs of the `Publish NPM Package` and `Create GitHub release` workflows, or a warning that one of them was not
     found. Report them.
6. **Follow the two runs started by the tag**, in the background too, and report each conclusion. Find each one by
   the tag, which is the branch of its run:

   ```bash
   gh run list -R maxGraph/maxGraph --workflow publish-npm-package.yml --branch v<target> --event push --limit 1 \
     --json databaseId,url,status,conclusion
   ```

   and the same with `create-github-release.yml`. When `Publish NPM Package` fails, point to the "Publish the npm
   package manually" section of the how-to, and to the case of a package that cannot be published. When
   `Create GitHub release` succeeds, the draft release exists: go on with
   [Finalization](finalization.md#finalization-finalize-the-github-release).
