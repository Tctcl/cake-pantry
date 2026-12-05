import { describe, expect, it } from 'vitest';

import { compareSemver, parseItemTag } from './git.ts';

describe('parseItemTag', () => {
  it('reads the kind, name and version', () => {
    expect(parseItemTag('agents/build@1.2.3')).toEqual({ path: 'agents/build', version: '1.2.3' });
    expect(parseItemTag('skills/conventional-commits@0.1.0')).toEqual({
      path: 'skills/conventional-commits',
      version: '0.1.0',
    });
  });

  it('ignores tags that are not item releases', () => {
    expect(parseItemTag('index')).toBeUndefined();
    expect(parseItemTag('v1.2.3')).toBeUndefined();
    expect(parseItemTag('tools/build@1.2.3')).toBeUndefined();
    expect(parseItemTag('agents/Build@1.2.3')).toBeUndefined();
    expect(parseItemTag('agents/build@1.2')).toBeUndefined();
    expect(parseItemTag('agents/build@1.2.3-beta')).toBeUndefined();
    expect(parseItemTag('agents/build@')).toBeUndefined();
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
