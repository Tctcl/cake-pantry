# Changelog Guard

Use when preparing a pantry item release.

Run the check from the repository root against the item folder:

```bash
node skills/changelog-guard/scripts/check-changelog.mjs agents/build
```

It reads `cake-item.json` and fails unless `CHANGELOG.md` contains a line
`## <version>` for the manifest version, with the newest version first.

- Bump `version` and add the matching section in the same change.
- Describe the change for the person installing the item, not the commit.
- Never rewrite an already released section.
