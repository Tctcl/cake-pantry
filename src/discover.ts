import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { isDirectory, readText } from './fs-utils.ts';
import { KINDS, KIND_DIR, itemPath } from './model.ts';
import type { Item, ItemManifest, Kind } from './model.ts';

export interface Discovery {
  items: Item[];
  /** Item folders whose manifest could not be read or parsed. */
  problems: string[];
}

export function discoverItems(root: string): Discovery {
  const items: Item[] = [];
  const problems: string[] = [];

  for (const kind of KINDS) {
    const kindDir = join(root, KIND_DIR[kind]);
    if (!isDirectory(kindDir)) continue;

    const names = readdirSync(kindDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();

    for (const name of names) {
      const dir = join(kindDir, name);
      const path = itemPath(kind, name);
      const manifestFile = join(dir, 'cake-item.json');
      let manifest: ItemManifest;
      try {
        manifest = JSON.parse(readText(manifestFile)) as ItemManifest;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        problems.push(`${path}: cannot read cake-item.json: ${message}`);
        continue;
      }
      items.push({ kind, name, path, dir, manifest });
    }
  }

  return { items, problems };
}

export function manifestsOfKind(items: Item[], kind: Kind): Item[] {
  return items.filter((item) => item.kind === kind);
}
