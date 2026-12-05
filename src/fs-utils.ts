import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** Files that belong to the item folder itself rather than the item's payload. */
export const META_FILES = new Set(['cake-item.json', 'README.md', 'CHANGELOG.md']);

/** Every regular file below `dir`, as slash-separated paths relative to it. */
export function walkFiles(dir: string, base = dir): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const absolute = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(absolute, base));
    } else if (entry.isFile()) {
      files.push(relative(base, absolute).split(sep).join('/'));
    }
  }
  return files.sort();
}

export function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

export function readText(path: string): string {
  return readFileSync(path, 'utf8');
}

/** Collapse CRLF so changelog and markdown checks behave the same on every platform. */
export function normalizeNewlines(text: string): string {
  return text.replace(/\r\n/g, '\n');
}
