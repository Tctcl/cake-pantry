import { describe, expect, it } from 'vitest';

import { compareSemver, itemTag, parseItemTag } from './git.ts';

describe('parseItemTag', () => {
  it('reads the kind, name and version and answers the folder', () => {
    expect(parseItemTag('agent/build@1.2.3')).toEqual({ path: 'agents/build', version: '1.2.3' });
    expect(parseItemTag('subagent/reviewer@1.0.0')).toEqual({ path: 'subagents/reviewer', version: '1.0.0' });
    expect(parseItemTag('mcp/github@1.0.0')).toEqual({ path: 'mcp/github', version: '1.0.0' });
    expect(parseItemTag('skill/conventional-commits@0.1.0')).toEqual({
      path: 'skills/conventional-commits',
      version: '0.1.0',
    });
  });

  it('round-trips the tag it names', () => {
    expect(parseItemTag(itemTag('skill', 'changelog-guard', '2.0.1'))).toEqual({
      path: 'skills/changelog-guard',
      version: '2.0.1',
    });
  });

  it('ignores tags that are not item releases', () => {
    expect(parseItemTag('index')).toBeUndefined();
    expect(parseItemTag('v1.2.3')).toBeUndefined();
    expect(parseItemTag('tools/build@1.2.3')).toBeUndefined();
    // The folder form is not a release tag: spec v1 names the kind.
    expect(parseItemTag('agents/build@1.2.3')).toBeUndefined();
    expect(parseItemTag('agent/Build@1.2.3')).toBeUndefined();
    expect(parseItemTag('agent/build@1.2')).toBeUndefined();
    expect(parseItemTag('agent/build@1.2.3-beta')).toBeUndefined();
    expect(parseItemTag('agent/build@')).toBeUndefined();
  });
});

describe('compareSemver', () => {
  it('compares numerically', () => {
    expect(compareSemver('1.10.0', '1.9.0')).toBeGreaterThan(0);
    expect(compareSemver('2.0.0', '1.99.99')).toBeGreaterThan(0);
    expect(compareSemver('1.0.0', '1.0.0')).toBe(0);
    expect(compareSemver('0.9.0', '1.0.0')).toBeLessThan(0);
  });
});
