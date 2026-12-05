# The Cake library format

Spec version **1**. This is the contract between
[Tctcl/cake-pantry](https://github.com/Tctcl/cake-pantry) and Cake. Anything in a
pantry item follows this document; `pnpm validate` enforces it on every pull
request.

If you find a real gap, propose the smallest change here and to the validator, so
both sides can be aligned before items depend on it.

## Kinds and folders

The pantry holds five kinds of item:

| Kind       | Folder        | What it is                                               |
| ---------- | ------------- | -------------------------------------------------------- |
| `agent`    | `agents/`     | An agent profile: instructions, model hints, tool grants |
| `subagent` | `subagents/`  | An agent another agent can delegate to                   |
| `skill`    | `skills/`     | Instructions, plus optional scripts and files            |
| `mcp`      | `mcp/`        | An MCP server definition and its auth methods            |
| `recipe`   | `recipes/`    | A project template: setup, checks, agents, skills, MCP   |

One folder per item: `<kind-dir>/<name>/`. `name` is a slug matching
`^[a-z0-9][a-z0-9-]{1,62}$` and is unique per kind. Every folder has:

- `cake-item.json` — the manifest (below);
- `README.md` — what the item does, for people;
- `CHANGELOG.md` — one `## <version>` section per release, newest first;
- the kind-specific files (a skill's `SKILL.md`, scripts, assets, an agent's
  instructions file).

Nothing else ships. Every file in the folder must be either one of those three
metadata files or listed in the manifest, and every listed file must exist.

## Manifest: `cake-item.json`

Common fields, all required unless marked otherwise:

```json
{
  "spec": 1,
  "kind": "agent | subagent | skill | mcp | recipe",
  "name": "slug, equals the folder name",
  "title": "Human title",
  "version": "semver x.y.z",
  "description": "One or two sentences",
  "author": { "name": "...", "url": "optional" },
  "license": "SPDX id, e.g. MIT",
  "tags": ["optional", "strings"],
  "runsCode": false
}
```

- `spec` is `1`.
- `version` is plain semver `x.y.z` (no pre-release or build suffix).
- `runsCode` must be `true` for a skill that ships scripts and for any stdio MCP
  server, and `false` for agents, sub agents and HTTP MCP servers. CI enforces it.
- Trust is **never** in the manifest. A `trust` field is rejected; trust lives in
  the generated index and comes from [`trust.json`](../trust.json).
- Credentials are never in the manifest. For an MCP server you describe which
  environment variables the user must supply, never their values.

## Kind blocks

Exactly one kind-specific key, named after the kind.

### Agent and sub agent

```json
"agent": {
  "instructions": "INSTRUCTIONS.md",
  "description": "when to use it (for sub agents: what the caller sees)",
  "modelHint": "optional, e.g. deepseek-v4.1-flash",
  "thinkingHint": "optional: off | low | medium | high",
  "tools": ["read", "grep", "glob", "ls"],
  "skills": ["optional pantry skill names"],
  "mcp": ["optional pantry mcp names"]
}
```

`tools` is a list of tool ids, or the string `"all"`. The sub agent block is
identical and lives under `"subagent"`. Never keys, never provider account ids.

A read-only agent grants only read-only tools (`read`, `grep`, `glob`, `ls`) and
says so in its README.

### Skill

```json
"skill": {
  "entry": "SKILL.md",
  "files": ["scripts/check-changelog.mjs"],
  "requires": { "bins": ["node"], "os": ["linux"] }
}
```

`files` lists every shipped file except `entry`. `requires.bins` names the
executables the scripts need; `requires.os` is optional and restricts the item
to `linux`, `darwin` or `win32`. A skill that ships a script sets `runsCode` to
`true`.

### MCP

```json
"mcp": {
  "transport": "http",
  "url": "https://example.com/mcp",
  "args": [],
  "env": [{ "name": "TOKEN", "description": "what it is used for", "secret": true }],
  "auth": ["oauth", "bearer"]
}
```

- `transport` is `http` or `stdio`.
- `http` needs `url`; `stdio` needs `command` and may have `args`.
- `env` describes what the user must supply; `secret` marks values Cake should
  treat as sensitive.
- `auth` lists supported methods, first is preferred: `none`, `bearer`, `oauth`.

### Recipe

```json
"recipe": {
  "agents": ["build"],
  "skills": ["conventional-commits"],
  "mcp": ["github"],
  "checks": ["pnpm test"],
  "setup": ["pnpm install"]
}
```

`checks` and `setup` are shell commands; `setup` runs once in a new project
folder. Cake does not install recipes yet; the format exists so the pantry can
hold them.

## Releases, tags and versions

A release of an item is the git tag `<kind>/<name>@<version>` on the commit that
sets that version. On merge to `main`, CI creates a tag for every manifest
version that has none. Do not create or move these tags by hand.

Bump `version` and add the matching `CHANGELOG.md` section in the same change.
Never rewrite a released section.

## Generated index

CI builds `index.json` on every merge to `main` and publishes it as the asset
`index.json` of the GitHub Release tagged `index`, replacing it each time. Its
stable URL is:

```text
https://github.com/Tctcl/cake-pantry/releases/download/index/index.json
```

Shape:

```json
{
  "spec": 1,
  "generatedAt": "ISO time",
  "commit": "full sha of main it was built from",
  "items": [
    {
      "kind": "agent", "name": "build", "title": "...", "description": "...",
      "tags": [],
      "author": { "name": "..." }, "license": "MIT", "runsCode": false,
      "trust": "first-party | verified | community",
      "latest": "1.0.0",
      "versions": [
        {
          "version": "1.0.0", "commit": "sha", "path": "agents/build",
          "files": [{ "path": "INSTRUCTIONS.md", "sha256": "hex" }],
          "verified": false
        }
      ]
    }
  ]
}
```

- `trust` comes from [`trust.json`](../trust.json), maintained by the
  maintainers only (see [`CODEOWNERS`](../CODEOWNERS)):
  `{ "first-party": ["agent/build"], "verified": { "skill/foo": ["1.0.0"] } }`.
  Everything else is `community`.
- `verified` is per version: a version not listed for that item is `community`
  for that version, and the item's `trust` is the level of its `latest` version.
- `files` lists every shipped file of the version with its sha256. A skill's
  `entry` is included.

## Integrity

Cake fetches a file from
`https://raw.githubusercontent.com/Tctcl/cake-pantry/<commit>/<path>/<file>` and
checks it against the sha256 listed in the index before storing anything. A
mismatch aborts the install.

## Checking an item

```bash
pnpm install
pnpm validate   # schema, folder/name, docs, files, runsCode, trust, secrets
pnpm test       # validator and index builder tests
pnpm index      # build index.json locally (ignored by git)
```
