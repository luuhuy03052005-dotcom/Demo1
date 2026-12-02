import { describe, expect, it } from 'vitest';

import { normalizeSourceText } from './index.js';

describe('normalizeSourceText', () => {
  it('normalizes CRLF and lone CR to LF exactly once', () => {
    const normalized = normalizeSourceText('const a = 1;\r\n\tconst b = 2;\r');

    expect(normalized).toBe('const a = 1;\n\tconst b = 2;\n');
    expect(normalizeSourceText(normalized)).toBe(normalized);
  });

  it('preserves whitespace other than line endings', () => {
    expect(normalizeSourceText('  a\t \n b  ')).toBe('  a\t \n b  ');
  });
});
