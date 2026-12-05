import { discoverItems } from '../discover.ts';
import { itemTag, listTags, parseItemTag } from '../git.ts';

/**
 * Prints the `<kind>/<name>@<version>` tags that exist as a manifest version but
 * have no git tag yet, one per line. `release.yml` creates and pushes each one.
 */
const root = process.cwd();
const tagged = new Set<string>();

for (const tag of listTags(root)) {
  const parsed = parseItemTag(tag);
  if (parsed) tagged.add(`${parsed.path}@${parsed.version}`);
}

const discovery = discoverItems(root);
if (discovery.problems.length > 0) {
  for (const problem of discovery.problems) console.error(`- ${problem}`);
  process.exitCode = 1;
} else {
  for (const item of discovery.items) {
    const version = String(item.manifest.version);
    if (!tagged.has(`${item.path}@${version}`)) console.log(itemTag(item.kind, item.name, version));
  }
}
