import { compareSemver } from './git.ts';
import type { Item, ItemManifest } from './model.ts';

export type TrustLevel = 'first-party' | 'verified' | 'community';

export interface TrustFile {
  'first-party'?: string[];
  verified?: Record<string, string[]>;
}

export interface IndexFile {
  path: string;
  sha256: string;
}

export interface IndexVersion {
  version: string;
  commit: string;
  path: string;
  files: IndexFile[];
  verified: boolean;
}

export interface IndexItem {
  kind: Item['kind'];
  name: string;
  title: string;
  description: string;
  tags: string[];
  author: ItemManifest['author'];
  license: string;
  runsCode: boolean;
  trust: TrustLevel;
  latest: string;
  versions: IndexVersion[];
}

export interface PantryIndex {
  spec: 1;
  generatedAt: string;
  commit: string;
  items: IndexItem[];
}

/** Versions of one item that have a release tag, newest content per version. */
export interface CollectedVersion {
  version: string;
  commit: string;
  manifest: ItemManifest;
  files: IndexFile[];
}

export interface BuildIndexInput {
  items: Item[];
  versionsByPath: Map<string, CollectedVersion[]>;
  trust: TrustFile;
  generatedAt: string;
  commit: string;
}

export function buildIndex(input: BuildIndexInput): PantryIndex {
  const firstParty = new Set(input.trust['first-party'] ?? []);
  const verified = input.trust.verified ?? {};

  const items: IndexItem[] = input.items.map((item) => {
    const versions = [...(input.versionsByPath.get(item.path) ?? [])].sort((a, b) =>
      compareSemver(a.version, b.version),
    );
    const latest = versions.at(-1);
    if (!latest) {
      throw new Error(
        `${item.path}: no released version; run \`pnpm tags\` and create the tag before building the index`,
      );
    }

    // trust.json names an item `<kind>/<name>` (spec v1), which is not its folder: `agent/build` lives in `agents/build`.
    const trustKey = `${item.kind}/${item.name}`;
    const verifiedVersions = new Set(verified[trustKey] ?? []);
    let trust: TrustLevel = 'community';
    if (firstParty.has(trustKey)) trust = 'first-party';
    else if (verifiedVersions.has(latest.version)) trust = 'verified';

    return {
      kind: item.kind,
      name: item.name,
      title: latest.manifest.title,
      description: latest.manifest.description,
      tags: latest.manifest.tags ?? [],
      author: latest.manifest.author,
      license: latest.manifest.license,
      runsCode: latest.manifest.runsCode,
      trust,
      latest: latest.version,
      versions: versions.map((version) => ({
        version: version.version,
        commit: version.commit,
        path: item.path,
        files: version.files,
        verified: verifiedVersions.has(version.version),
      })),
    };
  });

  items.sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name));

  return {
    spec: 1,
    generatedAt: input.generatedAt,
    commit: input.commit,
    items,
  };
}
