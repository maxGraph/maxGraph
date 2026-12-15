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
   `gh release view v<target> --json body -q .body > RELEASE_BODY_CURRENT.md`. When that file already exists, a
   previous run stopped on a body mismatch (step 7) and it holds the only copy of the body before that edit: stop and
   ask the user instead of overwriting it.
2. Split it at the `## Resources` line. Everything from `## Resources` onward is the **preserved
   suffix** and must be kept **byte-for-byte**, except the `TODO` line of step 5.
3. Write the new body to `RELEASE_BODY_NEW.md`: generated top section + the preserved suffix (starting
   at `## Resources`).
4. **Keep the release date already in the draft.** The workflow set the real date on the first line
   (`_Version <version> released on <date>._`); reuse that exact line from the current draft instead of
   the generated `<RELEASE_DATE>` placeholder, so the finalize step never overwrites the actual date.
5. The suffix opens with the line `**TODO: Validate the milestone URL and update it if needed**`. Check the milestone
   link below it against the milestone of the release, managed in
   [part 1](preparation-collect.md#milestone-management): when it is right, remove that line, the only change
   allowed in the suffix. Otherwise keep it and tell the user.
6. Show the user exactly what will be preserved before applying, then:
   `gh release edit v<target> --notes-file RELEASE_BODY_NEW.md`
7. Read the body back, `gh release view v<target> --json body -q .body`, and compare it with `RELEASE_BODY_NEW.md`,
   leaving aside the final newline `gh` adds. When they differ, stop, show the difference and keep the three files:
   `RELEASE_BODY_CURRENT.md` is the only copy of the body before the edit. Otherwise delete `RELEASE_BODY_CURRENT.md`,
   `RELEASE_BODY_NEW.md` and `RELEASE_NOTES_DRAFT.md`.

Guard: if `## Resources` is not found in the current draft body, **stop and ask the user** instead of
editing (do not risk overwriting content that cannot be regenerated).

**Alternative: write to a file.**

When the draft does not exist yet, or the user prefers not to touch it, write the generated top section
to `RELEASE_NOTES_DRAFT.md` at the repo root. This file is already ignored by `.gitignore`.

### 12b. Publish the release

A published release cannot go back to a draft, so check the draft first:
`gh release view v<target> -R maxGraph/maxGraph --json isDraft,body,assets`. Stop and report when it is not a draft,
when the examples or website zip is missing from the assets, or when its body still holds a prompt of the template of
`.github/workflows/create-github-release.yml`: a `**TODO` line, `**Adapt this one liner summary**`,
`This new version improves ...`, `_If appropriate, briefly explain`, `<PR_NUMBER>`, the `<RELEASE_DATE>` placeholder,
or a `milestone/x` link, which the workflow writes when it finds no milestone named after the version.

Then give the URL of the draft so that the user reviews it, and ask with a menu whether to publish it. Publish only
after that explicit OK, and create the announcement in the same call:

```bash
gh release edit v<target> -R maxGraph/maxGraph --draft=false --discussion-category Announces
```

`discussion_category_name` of the release API creates a discussion of that category and links it to the release. This
replaces the box of the release page that had to be ticked by hand before publishing, which was easy to forget: a
release published without it gets no announcement. Do not set the category on the draft beforehand: the API shows
nothing of it on a draft, so it cannot be checked, while the publishing call sets it in the same request.

Check the result: `gh api repos/maxGraph/maxGraph/releases/tags/v<target> -q '"draft=\(.draft) discussion=\(.discussion_url // "NONE")"'`
must give `draft=false` and a discussion URL. Then go on with [step 13](#13-announcement), which handles a `NONE`
discussion.

### 13. Announcement

Once the release is published, by [step 12b](#12b-publish-the-release) or by hand:

1. **Find the discussion**: `gh api repos/maxGraph/maxGraph/releases/tags/v<target> -q .discussion_url`. When it is
   empty, the release has no announcement: offer to create it with
   `gh release edit v<target> -R maxGraph/maxGraph --discussion-category Announces`, then read the URL again. The
   release API documents that the parameter creates the discussion when none is linked, but this was not tried on a
   published release: when the URL is still empty, ask the user to create the discussion from the release page.
2. **Title**: the announcements are titled `✨ Announcing maxGraph <version> 🎉`. Apply that title without asking,
   since it is the same for every release, with the GraphQL `updateDiscussion` mutation, the discussion id being read
   with `repository(owner: "maxGraph", name: "maxGraph") { discussion(number: <N>) { id title } }`. Print the old and
   the new title.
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
