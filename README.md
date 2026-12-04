# Cake Pantry

The library for [Cake](https://github.com/Tctcl/cake-harness): agents, sub agents, skills, MCP servers and
**recipes** (project templates) that a Cake install can add with one click. Browse it at
[tctcl.de/apps/cake/library](https://tctcl.de/apps/cake/library/) (coming soon).

## What lives here

```text
agents/      agent profiles: prompt, model hints, tool grants (never keys)
subagents/   sub agents an agent can delegate to
skills/      instructions plus optional scripts and files, with declared requirements
mcp/         MCP server definitions and the auth methods they support
recipes/     project templates: repository setup, checks, agents and skills to start with
```

One folder per item, each with a manifest in the format the spec defines.

## Trust levels

- **first-party**: made and maintained by the Cake project.
- **verified**: a community item the maintainer reviewed, for that exact version.
- **community**: passed the automated checks, not reviewed.

The level is set in the generated index by the maintainers, never by an item's own files.

## Versions

Every item has a semver version. Each release is a tag `<kind>/<name>@<version>` with a GitHub Release
asset, which Cake installs from. Cake shows you when a newer version exists and what changed, and you
decide whether to update or stay on your version.

## Contributing

Open a pull request with your item. The contribution guide, the manifest spec and the CI checks are
being written now; until they land, open an issue first.

## License

MIT, see [LICENSE](LICENSE). By contributing, you agree your contribution is licensed under the same terms.
