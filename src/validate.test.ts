import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { validateRepo } from './validate.ts';

const fixture = (name: string): string =>
  fileURLToPath(new URL(`../test/fixtures/${name}`, import.meta.url));
const schemaDir = fileURLToPath(new URL('../spec/schema', import.meta.url));

describe('validateRepo', () => {
  it('accepts valid items of every planted kind', () => {
    const result = validateRepo(fixture('valid-repo'), { schemaDir });
    expect(result.problems).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.items).toBe(5);
  });

  it('rejects a folder name that is not a slug', () => {
    const result = validateRepo(fixture('invalid-repo'), { schemaDir });
    expect(result.problems).toContain('agents/Bad: folder name must match /^[a-z0-9][a-z0-9-]{1,62}$/');
  });

  it('reports schema violations', () => {
    const result = validateRepo(fixture('invalid-repo'), { schemaDir });
    expect(
      result.problems.some(
        (problem) =>
          problem.startsWith('agents/broken: schema:') && problem.includes('description'),
      ),
    ).toBe(true);
  });

  it('requires a changelog section for the manifest version', () => {
    const result = validateRepo(fixture('invalid-repo'), { schemaDir });
    expect(result.problems).toContain('agents/broken: CHANGELOG.md has no "## 1.0.0" section');
  });

  it('rejects a trust field in the manifest', () => {
    const result = validateRepo(fixture('invalid-repo'), { schemaDir });
    expect(result.problems).toContain(
      'agents/trusty: manifest must not carry a "trust" field; trust lives in trust.json',
    );
    expect(
      result.problems.some(
        (problem) =>
          problem.startsWith('agents/trusty: schema:') && problem.includes('additional'),
      ),
    ).toBe(true);
  });

  it('reports declared files that are missing and shipped files that are unlisted', () => {
    const result = validateRepo(fixture('invalid-repo'), { schemaDir });
    expect(result.problems).toContain(
      'skills/extra: declared file "missing.md" does not exist',
    );
    expect(result.problems).toContain(
      'skills/extra: file "scripts/tool.py" ships but is not listed in the manifest (skill)',
    );
  });

  it('rejects a skill with scripts that claims runsCode false', () => {
    const result = validateRepo(fixture('invalid-repo'), { schemaDir });
    expect(result.problems).toContain('skills/extra: ships scripts, so runsCode must be true');
  });

  it('rejects a stdio MCP server that claims runsCode false', () => {
    const result = validateRepo(fixture('invalid-repo'), { schemaDir });
    expect(result.problems).toContain('mcp/shell: stdio MCP servers must set runsCode to true');
  });

  it('finds secrets and environment files', () => {
    const result = validateRepo(fixture('invalid-repo'), { schemaDir });
    expect(result.problems).toContain(
      'skills/leaky: ".env" looks like an environment file; never ship secrets',
    );
    expect(result.problems).toContain('skills/leaky: "SKILL.md" looks like it contains a GitHub token');
  });

  it('returns problems instead of throwing for unreadable manifests', () => {
    const result = validateRepo(fixture('invalid-repo'), { schemaDir });
    expect(result.ok).toBe(false);
    expect(result.problems.length).toBeGreaterThan(5);
  });
});
