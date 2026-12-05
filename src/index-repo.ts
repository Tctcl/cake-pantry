import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { discoverItems } from './discover.ts';
import { walkFiles } from './fs-utils.ts';
import { filesAtCommit, git, headCommit, itemAtCommit, listTags, parseItemTag, readAtCommit, sha256 } from './git.ts';
import { buildIndex } from './index-build.ts';
import type { CollectedVersion, PantryIndex, TrustFile } from './index-build.ts';

export interface IndexBuildResult {
  index: PantryIndex;
  /** Versions the index lists that have no tag yet (their content is the working tree). */
  untagged: string[];
}

/**
 * Collects every released version from `<kind>/<name>@<version>` tags, then adds
 * the working-tree version when it has no tag yet. On `main` the release workflow
 * creates the tag first, so the untagged path only serves local runs.
 */
export function buildRepoIndex(root: string, now = new Date()): IndexBuildResult {
  const discovery = discoverItems(root);
  if (discovery.problems.length > 0) {
    throw new Error(`cannot build the index:\n${discovery.problems.join('\n')}`);
  }

  const tagsByPath = new Map<string, { version: string; commit: string }[]>();
  for (const tag of listTags(root)) {
    const parsed = parseItemTag(tag);
    if (!parsed) continue;
    const list = tagsByPath.get(parsed.path) ?? [];
    list.push({ version: parsed.version, commit: git(root, ['rev-list', '-n', '1', tag]) });
    tagsByPath.set(parsed.path, list);
  }

  const commit = headCommit(root);
  const versionsByPath = new Map<string, CollectedVersion[]>();
  const untagged: string[] = [];

  for (const item of discovery.items) {
    const versions: CollectedVersion[] = [];
    const seenVersions = new Set<string>();

    for (const tagged of tagsByPath.get(item.path) ?? []) {
      if (seenVersions.has(tagged.version)) continue;
      seenVersions.add(tagged.version);
      const atTag = itemAtCommit(root, tagged.commit, item);
      versions.push({
        version: tagged.version,
        commit: tagged.commit,
        manifest: atTag.manifest,
        files: filesAtCommit(root, tagged.commit, item.path).map((file) => ({
          path: file,
          sha256: sha256(readAtCommit(root, tagged.commit, `${item.path}/${file}`)),
        })),
      });
    }

    const version = item.manifest.version;
    if (!seenVersions.has(version)) {
      if (!process.env['CI']) untagged.push(`${item.path}@${version}`);
      versions.push({
        version,
        commit,
        manifest: item.manifest,
        files: walkFiles(item.dir)
          .filter((file) => !['cake-item.json', 'README.md', 'CHANGELOG.md'].includes(file))
          .map((file) => ({
            path: file,
            sha256: sha256(readFileSync(join(item.dir, file))),
          })),
      });
    }

    versionsByPath.set(item.path, versions);
  }

  const index = buildIndex({
    items: discovery.items,
    versionsByPath,
    trust: readTrust(root),
    generatedAt: now.toISOString(),
    commit,
  });

  return { index, untagged };
}

export function readTrust(root: string): TrustFile {
  const raw: unknown = JSON.parse(readFileSync(join(root, 'trust.json'), 'utf8'));
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error('trust.json must be an object');
  }
  return raw as TrustFile;
}
