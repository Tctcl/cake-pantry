import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

import { KINDS, KIND_DIR } from './model.ts';
import type { Item, Kind } from './model.ts';

export function git(root: string, args: string[]): string {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
}

export function headCommit(root: string): string {
  return git(root, ['rev-parse', 'HEAD']);
}

export function listTags(root: string): string[] {
  return git(root, ['tag', '--list']).split('\n').filter(Boolean);
}

/** `<kind>/<name>@<version>` -> its parts, or undefined for unrelated tags. */
/**
 * Reads a release tag `<kind>/<name>@<version>` (spec v1, e.g. `agent/build@1.2.0`) and answers the item's folder
 * path and the version. Anything else, `index` or a tag in the folder form included, is not an item release.
 */
export function parseItemTag(tag: string): { path: string; version: string } | undefined {
  const at = tag.lastIndexOf('@');
  if (at <= 0 || at === tag.length - 1) return undefined;
  const match = /^(agent|subagent|skill|mcp|recipe)\/([a-z0-9][a-z0-9-]{1,62})$/.exec(tag.slice(0, at));
  const version = tag.slice(at + 1);
  if (match === null) return undefined;
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) return undefined;
  const kind = KINDS.find((candidate) => candidate === match[1]);
  const name = match[2];
  if (kind === undefined || name === undefined) return undefined;
  return { path: `${KIND_DIR[kind]}/${name}`, version };
}

/** The release tag of one item version, as spec v1 names it. */
export function itemTag(kind: Kind, name: string, version: string): string {
  return `${kind}/${name}@${version}`;
}

/** Files of an item folder at a commit, excluding the repository-level metadata. */
export function filesAtCommit(root: string, commit: string, itemPath: string): string[] {
  return git(root, ['ls-tree', '-r', '--name-only', commit, '--', itemPath])
    .split('\n')
    .filter(Boolean)
    // Every file, the manifest and README included: Cake fetches exactly what the index lists and verifies each one.
    .map((file) => file.slice(itemPath.length + 1));
}

export function readAtCommit(root: string, commit: string, path: string): Buffer {
  return execFileSync('git', ['show', `${commit}:${path}`], { cwd: root });
}

export function sha256(content: Buffer): string {
  return createHash('sha256').update(content).digest('hex');
}

export function itemAtCommit(root: string, commit: string, item: Item): Item {
  const manifest = JSON.parse(
    readAtCommit(root, commit, `${item.path}/cake-item.json`).toString('utf8'),
  ) as Item['manifest'];
  return { ...item, manifest };
}

export function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let index = 0; index < 3; index += 1) {
    const diff = (pa[index] ?? 0) - (pb[index] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}
