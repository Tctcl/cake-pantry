import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { buildRepoIndex } from '../index-repo.ts';

const root = process.cwd();

try {
  const { index, untagged } = buildRepoIndex(root);
  const output = join(root, 'index.json');
  writeFileSync(output, `${JSON.stringify(index, null, 2)}\n`);
  console.log(`index.json: ${index.items.length} items, commit ${index.commit}`);
  for (const version of untagged) {
    console.warn(`untagged: ${version} (using the working tree; CI creates the tag first)`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
