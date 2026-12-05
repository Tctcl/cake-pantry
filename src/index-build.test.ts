import { describe, expect, it } from 'vitest';

import { buildIndex } from './index-build.ts';
import type { CollectedVersion } from './index-build.ts';
import type { Item, ItemManifest } from './model.ts';

const manifest = (overrides: Partial<ItemManifest> = {}): ItemManifest => ({
  spec: 1,
  kind: 'skill',
  name: 'demo',
  title: 'Demo',
  version: '1.0.0',
  description: 'Demo item.',
  author: { name: 'Cake' },
  license: 'MIT',
  runsCode: false,
  ...overrides,
});

const item = (path: string, name: string): Item => ({
  kind: 'skill',
  name,
  path,
  dir: path,
  manifest: manifest({ kind: 'skill', name }),
});

const version = (value: string, title: string): CollectedVersion => ({
  version: value,
  commit: `commit-${value}`,
  manifest: manifest({ version: value, title }),
  files: [{ path: 'SKILL.md', sha256: 'abc' }],
});

describe('buildIndex', () => {
  it('sorts versions by semver and takes the latest', () => {
    const index = buildIndex({
      items: [item('skills/demo', 'demo')],
      versionsByPath: new Map([
        ['skills/demo', [version('1.10.0', 'New'), version('1.9.0', 'Old')]],
      ]),
      trust: {},
      generatedAt: '2026-01-01T00:00:00.000Z',
      commit: 'head',
    });

    expect(index.spec).toBe(1);
    expect(index.items).toHaveLength(1);
    const entry = index.items[0];
    expect(entry?.latest).toBe('1.10.0');
    expect(entry?.title).toBe('New');
    expect(entry?.versions.map((v) => v.version)).toEqual(['1.9.0', '1.10.0']);
  });

  it('marks first-party items as first-party', () => {
    const index = buildIndex({
      items: [item('skills/demo', 'demo')],
      versionsByPath: new Map([['skills/demo', [version('1.0.0', 'Demo')]]]),
      trust: { 'first-party': ['skills/demo'] },
      generatedAt: '2026-01-01T00:00:00.000Z',
      commit: 'head',
    });
    expect(index.items[0]?.trust).toBe('first-party');
  });

  it('gives verified status per version, not to the item when a newer version is unreviewed', () => {
    const index = buildIndex({
      items: [item('skills/demo', 'demo')],
      versionsByPath: new Map([
        ['skills/demo', [version('1.0.0', 'Reviewed'), version('1.1.0', 'New')]],
      ]),
      trust: { verified: { 'skills/demo': ['1.0.0'] } },
      generatedAt: '2026-01-01T00:00:00.000Z',
      commit: 'head',
    });

    const entry = index.items[0];
    expect(entry?.trust).toBe('community');
    expect(entry?.versions.find((v) => v.version === '1.0.0')?.verified).toBe(true);
    expect(entry?.versions.find((v) => v.version === '1.1.0')?.verified).toBe(false);
  });

  it('defaults to community', () => {
    const index = buildIndex({
      items: [item('skills/demo', 'demo')],
      versionsByPath: new Map([['skills/demo', [version('1.0.0', 'Demo')]]]),
      trust: {},
      generatedAt: '2026-01-01T00:00:00.000Z',
      commit: 'head',
    });
    expect(index.items[0]?.trust).toBe('community');
    expect(index.items[0]?.versions[0]?.verified).toBe(false);
  });

  it('fails loudly when an item has no released version', () => {
    expect(() =>
      buildIndex({
        items: [item('skills/demo', 'demo')],
        versionsByPath: new Map(),
        trust: {},
        generatedAt: '2026-01-01T00:00:00.000Z',
        commit: 'head',
      }),
    ).toThrow(/skills\/demo: no released version/);
  });
});
