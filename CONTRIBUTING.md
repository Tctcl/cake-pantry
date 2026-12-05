# Contributing

The pantry is the library for [Cake](https://github.com/Tctcl/cake-harness):
agents, sub agents, skills, MCP servers and recipes. Anyone can propose an item.
This guide covers the format, the checks, review and releases.

## Before you start

- Read the format: [`spec/README.md`](spec/README.md).
- For a large or unusual item (anything that ships a script or a stdio MCP
  server), open an issue first so the maintainer can say whether it fits.
- Items are MIT licensed. By opening a pull request you agree your contribution
  is licensed under the same terms (see [`LICENSE`](LICENSE)).

## Adding or changing an item

One folder per item, in the kind directory:

```text
agents/<name>/
  cake-item.json   manifest
  README.md        what it is, for people
  CHANGELOG.md     one "## <version>" section per release, newest first
  ...              the kind-specific files the manifest lists
```

Copy an existing item of the same kind as a starting point. Keep the folder name
equal to `name` in the manifest, and list **every** shipped file:

- a skill lists its `entry` (`SKILL.md`) and every other file in `files`;
- an agent or sub agent lists its `instructions` file;
- an MCP server and a recipe ship only the three metadata files.

Nothing else may sit in the folder. Trust is never part of the manifest: a
`trust` field fails validation, because trust is assigned by the maintainers in
[`trust.json`](trust.json).

Useful standards to copy from the seed items: `agents/build`, `agents/plan`,
`skills/conventional-commits`, `skills/changelog-guard`, `mcp/github`.

## What your item must satisfy

Run the same checks CI runs:

```bash
pnpm install
pnpm validate
pnpm test
```

`pnpm validate` enforces, per item:

- `cake-item.json` against the JSON Schema in [`spec/schema/`](spec/schema);
- folder name equals `name`, and the name is a slug unique within its kind;
- `README.md` exists and is not empty, and `CHANGELOG.md` has a `## <version>`
  section for the manifest version;
- every file listed in the manifest exists, and no unlisted file ships;
- `runsCode` is honest: `true` for a skill that ships scripts and for a stdio
  MCP server, `false` otherwise;
- no `trust` field and a valid SPDX license id;
- no secrets: private keys, GitHub/Slack/OpenAI-style tokens, and no `.env`
  files. Do not put credentials in an item; an MCP server describes the
  environment variables the user supplies, never their values.

## Review and trust levels

Every merged item has passed the automated checks. That is `community`: it works
with Cake, nobody vouched for what it does.

- **first-party** — made and maintained by the Cake project. Set in
  [`trust.json`](trust.json) by the maintainers.
- **verified** — the maintainer reviewed this exact version and vouches for it.
  Listed per version in `trust.json` (`"skill/foo": ["1.2.0"]`); a later release
  from the author drops back to `community` until it is reviewed again.
- **community** — merged after the automated checks, not reviewed.

To request a review for the verified badge, say so in the pull request and point
at what the item does and what it can reach. Items that run code get a closer
review: read every script and every command they run.

Maintainer-only files ([`CODEOWNERS`](CODEOWNERS)): `trust.json` and `.github/`.
A pull request touching them is not merged from a contributor.

## Versioning and releases

- Every item carries a semver `version` (`x.y.z`) in its manifest.
- Bump the version and add the matching `CHANGELOG.md` section in the same pull
  request. Describe the change for the person installing the item.
- On merge to `main`, CI creates the tag `<kind>/<name>@<version>` and publishes
  the generated index. Do not create, move or delete item tags by hand, and never
  rewrite an already released changelog section.
- Before `1.0.0`, a breaking change bumps the minor version.

## Pull requests

- Conventional Commits, lowercase subject, scope is the area:
  `feat(items): add reviewer sub agent`, `fix(spec): reject unlisted files`,
  `docs: describe the verified badge`.
- One logical change per commit; no formatting churn mixed with behaviour.
- Run `pnpm typecheck` as well when you change the tooling in `src/`.
- CI must be green. The `validate` check is required.
