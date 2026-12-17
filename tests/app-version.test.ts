import { describe, expect, it } from 'vitest';

import { compareVersions } from '../src/lib/app-version';

describe('compareVersions', () => {
  it('compares numerically, not as text', () => {
    expect(compareVersions('1.9.0', '1.10.0')).toBeLessThan(0);
    expect(compareVersions('1.10.0', '1.9.0')).toBeGreaterThan(0);
  });

  it('treats equal and missing parts as equal', () => {
    expect(compareVersions('1.2.3', '1.2.3')).toBe(0);
    expect(compareVersions('1.2', '1.2.0')).toBe(0);
  });
});
