#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = process.argv[2];
if (!folder) {
  console.error('usage: check-changelog.mjs <item-folder>');
  process.exit(2);
}

let manifest;
try {
  manifest = JSON.parse(readFileSync(join(folder, 'cake-item.json'), 'utf8'));
} catch (error) {
  console.error(`cannot read ${folder}/cake-item.json: ${error.message}`);
  process.exit(1);
}

let changelog;
try {
  changelog = readFileSync(join(folder, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n');
} catch {
  console.error(`${folder}/CHANGELOG.md is missing`);
  process.exit(1);
}

const version = manifest.version;
if (typeof version !== 'string' || !new RegExp(`^## ${version.replace(/[.*+?^${}()|[\]\]/g, '\$&')}$`, 'm').test(changelog)) {
  console.error(`${folder}: CHANGELOG.md has no "## ${version}" section`);
  process.exit(1);
}

const firstSection = changelog.match(/^## (.+)$/m)?.[1];
if (firstSection !== version) {
  console.error(`${folder}: newest CHANGELOG.md section is "${firstSection}", expected "${version}"`);
  process.exit(1);
}

console.log(`${folder}: changelog ok for ${version}`);
