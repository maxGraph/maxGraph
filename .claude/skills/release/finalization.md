# Finalization: finalize the GitHub release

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
