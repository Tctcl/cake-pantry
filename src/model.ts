export const KINDS = ['agent', 'subagent', 'skill', 'mcp', 'recipe'] as const;

export type Kind = (typeof KINDS)[number];

export const KIND_DIR: Record<Kind, string> = {
  agent: 'agents',
  subagent: 'subagents',
  skill: 'skills',
  mcp: 'mcp',
  recipe: 'recipes',
};

export interface Author {
  name: string;
  url?: string;
}

export interface ItemManifest {
  spec: number;
  kind: Kind;
  name: string;
  title: string;
  version: string;
  description: string;
  author: Author;
  license: string;
  tags?: string[];
  runsCode: boolean;
  [key: string]: unknown;
}

export interface Item {
  kind: Kind;
  name: string;
  /** Folder of the item relative to the repository root, e.g. `agents/build`. */
  path: string;
  /** Absolute folder path. */
  dir: string;
  manifest: ItemManifest;
}

export const NAME_PATTERN = /^[a-z0-9][a-z0-9-]{1,62}$/;
export const VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
export const LICENSE_PATTERN = /^[A-Za-z0-9.+-]+$/;

export function itemPath(kind: Kind, name: string): string {
  return `${KIND_DIR[kind]}/${name}`;
}
