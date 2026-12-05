import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { discoverItems } from './discover.ts';
import { META_FILES, normalizeNewlines, walkFiles } from './fs-utils.ts';
import {
  KINDS,
  KIND_DIR,
  LICENSE_PATTERN,
  NAME_PATTERN,
  VERSION_PATTERN,
  itemPath,
} from './model.ts';
import type { Item, Kind } from './model.ts';
import { createSchemaValidator } from './schema.ts';

export interface ValidateOptions {
  /** Directory holding the per-kind JSON Schemas. Defaults to `<root>/spec/schema`. */
  schemaDir?: string;
}

export interface ValidationResult {
  ok: boolean;
  items: number;
  problems: string[];
}

const SCRIPT_EXTENSIONS = new Set([
  '.bash',
  '.cjs',
  '.go',
  '.js',
  '.mjs',
  '.php',
  '.pl',
  '.ps1',
  '.py',
  '.rb',
  '.rs',
  '.sh',
  '.ts',
]);

const SECRET_PATTERNS: { name: string; pattern: RegExp }[] = [
  { name: 'private key block', pattern: /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/ },
  { name: 'GitHub token', pattern: /\bgh[opsu]_[A-Za-z0-9]{20,}/ },
  { name: 'GitHub fine-grained token', pattern: /\bgithub_pat_[A-Za-z0-9_]{20,}/ },
  { name: 'OpenAI/Anthropic style key', pattern: /\bsk-[A-Za-z0-9_-]{20,}/ },
  { name: 'Slack token', pattern: /\bxox[abprs]-[A-Za-z0-9-]{10,}/ },
  { name: 'AWS access key id', pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Google API key', pattern: /\bAIza[0-9A-Za-z_-]{35}\b/ },
];

/**
 * Validates every item folder in the repository. Returns all problems instead of
 * stopping at the first one so a pull request can be fixed in one pass.
 */
export function validateRepo(root: string, options: ValidateOptions = {}): ValidationResult {
  const schemaDir = options.schemaDir ?? join(root, 'spec', 'schema');
  const problems: string[] = [];
  const schemas = createSchemaValidator(schemaDir);
  const discovery = discoverItems(root);
  problems.push(...discovery.problems);

  if (!existsSync(join(root, 'LICENSE'))) {
    problems.push('repository: LICENSE is missing');
  }

  const seen = new Map<string, string>();
  for (const item of discovery.items) {
    const path = item.path;

    if (item.manifest.kind !== item.kind) {
      problems.push(
        `${path}: manifest kind "${String(item.manifest.kind)}" does not match folder kind "${item.kind}"`,
      );
      continue;
    }

    for (const message of schemas.validate(item.kind, item.manifest)) {
      problems.push(`${path}: schema: ${message}`);
    }

    if ('trust' in item.manifest) {
      problems.push(`${path}: manifest must not carry a "trust" field; trust lives in trust.json`);
    }

    if (!NAME_PATTERN.test(item.name)) {
      problems.push(`${path}: folder name must match ${String(NAME_PATTERN)}`);
    }
    if (item.manifest.name !== item.name) {
      problems.push(
        `${path}: manifest name "${String(item.manifest.name)}" must equal the folder name "${item.name}"`,
      );
    }
    if (typeof item.manifest.version === 'string' && !VERSION_PATTERN.test(item.manifest.version)) {
      problems.push(`${path}: version "${item.manifest.version}" is not semver x.y.z`);
    }
    if (typeof item.manifest.license !== 'string' || !LICENSE_PATTERN.test(item.manifest.license)) {
      problems.push(`${path}: a valid SPDX-style license id is required`);
    }

    const duplicateKey = `${item.kind}/${item.name}`;
    const previous = seen.get(duplicateKey);
    if (previous) {
      problems.push(`${path}: duplicate item, already declared by ${previous}`);
    } else {
      seen.set(duplicateKey, path);
    }

    problems.push(...checkDocs(item));
    problems.push(...checkFiles(item));
    problems.push(...checkRunsCode(item));
    problems.push(...checkSecrets(item));
  }

  return { ok: problems.length === 0, items: discovery.items.length, problems };
}

function checkDocs(item: Item): string[] {
  const problems: string[] = [];
  const readme = join(item.dir, 'README.md');
  if (!existsSync(readme)) {
    problems.push(`${item.path}: README.md is missing`);
  } else if (readFileSync(readme, 'utf8').trim().length === 0) {
    problems.push(`${item.path}: README.md is empty`);
  }

  const changelog = join(item.dir, 'CHANGELOG.md');
  if (!existsSync(changelog)) {
    problems.push(`${item.path}: CHANGELOG.md is missing`);
  } else {
    const text = normalizeNewlines(readFileSync(changelog, 'utf8'));
    const version = item.manifest.version;
    if (typeof version !== 'string') {
      problems.push(`${item.path}: cannot check CHANGELOG.md without a version`);
    } else if (!new RegExp(`^## ${escapeRegExp(version)}\\s*$`, 'm').test(text)) {
      problems.push(`${item.path}: CHANGELOG.md has no "## ${version}" section`);
    }
  }

  return problems;
}

function declaredFiles(item: Item): string[] {
  const manifest = item.manifest;
  if (item.kind === 'skill') {
    const skill = manifest.skill as { entry?: unknown; files?: unknown } | undefined;
    const files: string[] = [];
    if (typeof skill?.entry === 'string') files.push(skill.entry);
    if (Array.isArray(skill?.files)) {
      for (const file of skill.files) {
        if (typeof file === 'string') files.push(file);
      }
    }
    return files;
  }
  if (item.kind === 'agent' || item.kind === 'subagent') {
    const block = manifest[item.kind] as { instructions?: unknown } | undefined;
    return typeof block?.instructions === 'string' ? [block.instructions] : [];
  }
  return [];
}

function checkFiles(item: Item): string[] {
  const problems: string[] = [];
  const declared = declaredFiles(item);
  const actual = walkFiles(item.dir).filter((file) => !META_FILES.has(file));

  for (const file of declared) {
    if (!existsSync(join(item.dir, file))) {
      problems.push(`${item.path}: declared file "${file}" does not exist`);
    }
  }

  withinItself: for (const file of declared) {
    if (file.startsWith('/') || file.split('/').includes('..')) {
      problems.push(`${item.path}: declared file "${file}" must stay inside the item folder`);
      continue withinItself;
    }
    if (!actual.includes(file)) {
      problems.push(`${item.path}: declared file "${file}" is not shipped in the item folder`);
    }
  }

  const declaredSet = new Set(declared);
  for (const file of actual) {
    if (!declaredSet.has(file)) {
      problems.push(
        `${item.path}: file "${file}" ships but is not listed in the manifest (${item.kind})`,
      );
    }
  }

  return problems;
}

function checkRunsCode(item: Item): string[] {
  const problems: string[] = [];
  const runsCode = item.manifest.runsCode;

  if (item.kind === 'skill') {
    const shipped = walkFiles(item.dir).filter((file) => !META_FILES.has(file));
    const shipsScripts = shipped.some((file) => SCRIPT_EXTENSIONS.has(extensionOf(file)));
    if (shipsScripts && runsCode !== true) {
      problems.push(`${item.path}: ships scripts, so runsCode must be true`);
    }
    if (!shipsScripts && runsCode === true) {
      problems.push(`${item.path}: runsCode is true but the skill ships no scripts`);
    }
  }

  if (item.kind === 'mcp') {
    const mcp = item.manifest.mcp as { transport?: unknown } | undefined;
    if (mcp?.transport === 'stdio' && runsCode !== true) {
      problems.push(`${item.path}: stdio MCP servers must set runsCode to true`);
    }
    if (mcp?.transport === 'http' && runsCode === true) {
      problems.push(`${item.path}: http MCP servers must set runsCode to false`);
    }
  }

  if ((item.kind === 'agent' || item.kind === 'subagent') && runsCode === true) {
    problems.push(`${item.path}: agents and sub agents never run code themselves, runsCode must be false`);
  }

  return problems;
}

function checkSecrets(item: Item): string[] {
  const problems: string[] = [];
  for (const file of walkFiles(item.dir)) {
    const base = file.split('/').at(-1) ?? file;
    if (base === '.env' || base.startsWith('.env.')) {
      problems.push(`${item.path}: "${file}" looks like an environment file; never ship secrets`);
      continue;
    }
    if (!isScannableText(file)) continue;
    const text = readFileSync(join(item.dir, file), 'utf8');
    for (const { name, pattern } of SECRET_PATTERNS) {
      if (pattern.test(text)) {
        problems.push(`${item.path}: "${file}" looks like it contains a ${name}`);
      }
    }
  }
  return problems;
}

function isScannableText(file: string): boolean {
  return !/\.(?:png|jpe?g|gif|webp|ico|pdf|zip|gz|tgz|woff2?|ttf|mp4|webm)$/i.test(file);
}

function extensionOf(file: string): string {
  const index = file.lastIndexOf('.');
  return index === -1 ? '' : file.slice(index).toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export { KINDS, KIND_DIR, itemPath };
export type { Kind };
