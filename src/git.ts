import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

import type { Item } from './model.ts';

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
export function parseItemTag(tag: string): { path: string; version: string } | undefined {
  const at = tag.lastIndexOf('@');
  if (at <= 0 || at === tag.length - 1) return undefined;
  const path = tag.slice(0, at);
  const version = tag.slice(at + 1);
  if (!/^(agents|subagents|skills|mcp|recipes)\/[a-z0-9][a-z0-9-]{1,62}$/.test(path)) {
    return undefined;
  }
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) return undefined;
  return { path, version };
}

/** Files of an item folder at a commit, excluding the repository-level metadata. */
export function filesAtCommit(root: string, commit: string, itemPath: string): string[] {
  return git(root, ['ls-tree', '-r', '--name-only', commit, '--', itemPath])
    .split('\n')
    .filter(Boolean)
    .map((file) => file.slice(itemPath.length + 1))
    .filter((file) => !['cake-item.json', 'README.md', 'CHANGELOG.md'].includes(file));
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
