import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { Ajv2020 } from 'ajv/dist/2020.js';
import type { AnySchema, ErrorObject, ValidateFunction } from 'ajv/dist/2020.js';

import { KINDS } from './model.ts';
import type { Kind } from './model.ts';

export interface SchemaValidator {
  validate(kind: Kind, manifest: unknown): string[];
}

/**
 * Loads `spec/schema/<kind>.json` and compiles one validator per kind.
 * `allErrors` is on so a contributor sees every schema problem at once.
 */
export function createSchemaValidator(schemaDir: string): SchemaValidator {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  // Schemas use `format: "uri"`; ajv-formats is not a dependency, so a plain
  // absolute-URL check stands in for it (authors and MCP URLs only).
  ajv.addFormat('uri', /^[a-z][a-z0-9+.-]*:\/\/\S+$/i);
  const validators = new Map<Kind, ValidateFunction>();

  for (const kind of KINDS) {
    const schema = JSON.parse(readFileSync(join(schemaDir, `${kind}.json`), 'utf8')) as AnySchema;
    validators.set(kind, ajv.compile(schema));
  }

  return {
    validate(kind, manifest) {
      const validator = validators.get(kind);
      if (!validator) throw new Error(`no schema compiled for kind ${kind}`);
      if (validator(manifest)) return [];
      return (validator.errors ?? []).map(formatError);
    },
  };
}

function formatError(error: ErrorObject): string {
  const at = error.instancePath === '' ? '(root)' : error.instancePath;
  const extra =
    error.keyword === 'additionalProperties'
      ? ` ${String((error.params as { additionalProperty?: string }).additionalProperty ?? '')}`
      : '';
  return `${at}: ${error.message ?? 'is invalid'}${extra}`.trim();
}
