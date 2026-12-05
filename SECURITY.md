# Security

## Reporting

Report vulnerabilities privately through GitHub:
[Security advisories](https://github.com/Tctcl/cake-pantry/security/advisories/new).
Do not open a public issue. We aim to answer within a week and will credit you
if you want.

## Scope

- **The tooling** in `src/` and the workflows in `.github/`.
- **The published index**: a manipulated `index.json`, a wrong sha256, or a tag
  that points at content other than the one the index describes.
- **Items that run code**: a skill script or a stdio MCP server that does
  something other than what its README and manifest say. These are reviewed
  before merge and checked by `pnpm validate`, but the checks are not a sandbox.
- **Secrets** committed to an item folder.

The validator's secret scan is a simple pattern match (private keys, common
token prefixes, `.env` files). It reduces accidents; it is not a guarantee. If a
credential ever lands in this repository, treat it as compromised, rotate it,
and tell the maintainer.

## What is not a vulnerability

- An item's behaviour that its own README describes; installing is a choice.
- Missing hardening in a first-party prompt or skill that has no code path.
- The absence of the verified badge on a community item.

Cake fetches item files from `raw.githubusercontent.com` at the commit recorded
in the index and checks each file's sha256 before storing it. A mismatch aborts
the install. Reports about that verification belong to
[cake-harness](https://github.com/Tctcl/cake-harness/security).
